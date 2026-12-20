import json
import uuid
from datetime import date
from functools import wraps
from pathlib import Path

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.cache import cache
from django.core.exceptions import ValidationError, PermissionDenied
from django.db import IntegrityError, transaction
from django.db.models import Count, Prefetch, Q
from django.http import JsonResponse, Http404
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .media import check_upload, duration_ms, serve, voice_message
from .models import Annotation, Assignment, Course, Enrollment, Feedback, Submission, student_code, teacher_code


def endpoint(methods=("POST",), public=False):
    def decorate(fn):
        @never_cache
        @require_http_methods(methods)
        @wraps(fn)
        def view(request, **kwargs):
            if not public and not request.user.is_authenticated:
                return JsonResponse({"error": "请重新登录。"}, status=401)
            try:
                return fn(request, **kwargs)
            except ValidationError as error:
                return JsonResponse({"error": error.messages[0]}, status=400)
            except (PermissionDenied, Http404):
                return JsonResponse({"error": "内容不存在或没有访问权限。"}, status=404)
        return view
    return decorate


def field(request, key, limit, required=True):
    value = request.POST.get(key, "").strip()
    if required and not value:
        raise ValidationError("请完整填写必填项。")
    if len(value) > limit or "\x00" in value:
        raise ValidationError(f"输入内容无效或超过 {limit} 个字符。")
    return value


def membership(user, course, teacher=None):
    members = Enrollment.objects.select_related("organization").filter(
        user=user, organization_id=course, organization__is_active=True,
    )
    if teacher is not None:
        members = members.filter(is_admin=teacher)
    return get_object_or_404(members)


def person(user):
    return {"id": user.id, "name": user.first_name or user.username, "username": user.username}


def session_info(request):
    result = {"csrf": get_token(request), "user": None, "spaces": []}
    if request.user.is_authenticated:
        result["user"] = person(request.user)
        result["spaces"] = [
            {"id": m.organization_id, "name": m.organization.name, "teacher": m.is_admin}
            for m in Enrollment.objects.filter(user=request.user, organization__is_active=True)
            .select_related("organization").order_by("id")
        ]
    return JsonResponse(result)


@endpoint(["GET"], public=True)
def session(request):
    return session_info(request)


@endpoint(public=True)
def account(request, action):
    if action == "logout":
        logout(request)
        return session_info(request)
    username = User.normalize_username(field(request, "username", 40))
    if len(username) > 40:
        raise ValidationError("账号不能超过 40 个字符。")
    password = request.POST.get("password", "")
    if not 8 <= len(password) <= 128 or not password.strip():
        raise ValidationError("密码长度为 8 到 128 位。")
    if action == "register":
        UnicodeUsernameValidator()(username)
        try:
            user = User.objects.create_user(username=username, first_name=field(request, "name", 30),
                                            password=password)
        except IntegrityError:
            raise ValidationError("这个账号已被注册。")
    elif action == "login":
        key = f"auth:{username.encode().hex()}"
        if cache.get(key, 0) >= 10:
            raise ValidationError("尝试过于频繁，请 5 分钟后再试。")
        user = authenticate(request, username=username, password=password)
        if not user:
            cache.add(key, 0, 300)
            cache.incr(key)
            raise ValidationError("账号或密码错误。")
        cache.delete(key)
    else:
        raise Http404
    login(request, user)
    return session_info(request)


@endpoint()
@transaction.atomic
def spaces(request, action):
    if action == "create":
        space = Course.objects.create(name=field(request, "name", 60), slug=uuid.uuid4().hex)
        space.add_user(request.user)
    elif action == "join":
        code = field(request, "code", 16).upper()
        space = Course.objects.filter(Q(student_code=code) | Q(teacher_code=code), is_active=True).first()
        if not space:
            raise ValidationError("邀请码不正确或已失效。")
        if space.is_member(request.user):
            raise ValidationError("你已经是这个空间的成员。")
        space.add_user(request.user, is_admin=space.teacher_code == code)
    else:
        raise Http404
    return JsonResponse({"id": space.id})


@endpoint()
def rotate(request, space_id):
    space = membership(request.user, space_id, True).organization
    if request.POST.get("role") == "teacher":
        space.teacher_code = teacher_code()
        space.save(update_fields=["teacher_code"])
    elif request.POST.get("role") == "student":
        space.student_code = student_code()
        space.save(update_fields=["student_code"])
    else:
        raise ValidationError("请选择邀请码类型。")
    return JsonResponse({})


def attachment(file, kind, pk):
    if file:
        return {"name": Path(file.name).name, "url": f"/api/files/{kind}/{pk}"}


def work_record(work, teacher, favorites):
    return {
        "id": work.id, "student": person(work.student), "submitted": work.submitted_at,
        "audio": attachment(work.file, "work", work.id), "answers": work.answers,
        "favorite": teacher and work.id in favorites, "annotations": work.note_count,
        "feedback": [{"teacher": person(f.teacher), "content": f.content, "created": f.created_at}
                     for f in work.feedback.all()],
    }


@endpoint(["GET"])
def dashboard(request, space_id):
    member = membership(request.user, space_id)
    space, teacher = member.organization, member.is_admin
    data = {"id": space.id, "teacher": teacher, "tasks": []}
    works = Submission.objects.select_related("student").annotate(note_count=Count("annotation")).prefetch_related(Prefetch(
        "feedback", queryset=Feedback.objects.select_related("teacher").order_by("id")
    )).order_by("-id")
    favorites = set()
    if teacher:
        data.update(studentCode=space.student_code, teacherCode=space.teacher_code,
                    members=[dict(person(m.user), teacher=m.is_admin)
                             for m in space.organization_users.select_related("user").order_by("-is_admin", "id")])
        favorites = set(request.user.favorites.filter(assignment__course=space).values_list("id", flat=True))
    else:
        works = works.filter(student=request.user)
    tasks = space.assignments.select_related("teacher").annotate(note_count=Count("annotation")).prefetch_related(
        Prefetch("submissions", queryset=works)
    ).order_by("-id")
    for task in tasks:
        data["tasks"].append({
            "id": task.id, "title": task.title, "description": task.description,
            "created": task.created_at, "due": task.due_date, "teacher": person(task.teacher),
            "questions": task.questions, "score": attachment(task.score, "score", task.id),
            "audio": attachment(task.audio, "audio", task.id),
            "annotations": task.note_count, "works": [work_record(w, teacher, favorites) for w in task.submissions.all()],
        })
    return JsonResponse(data)


@endpoint()
def publish(request, space_id):
    member = membership(request.user, space_id, True)
    try:
        due = date.fromisoformat(request.POST["due"]) if request.POST.get("due") else None
    except ValueError:
        raise ValidationError("请检查截止日期。")
    score, audio = request.FILES.get("score"), request.FILES.get("audio")
    if not score and not audio:
        raise ValidationError("请至少上传一份谱例或示范音频。")
    task = Assignment.objects.create(
        course=member.organization, teacher=request.user, title=field(request, "title", 100),
        description=field(request, "description", 4000, False), due_date=due,
        score=check_upload(score, False) if score else "", audio=check_upload(audio, True) if audio else "",
    )
    return JsonResponse({"id": task.id})


@endpoint()
def submit(request, task_id):
    task = get_object_or_404(Assignment, pk=task_id)
    membership(request.user, task.course_id, False)
    try:
        answers = json.loads(request.POST.get("answers", ""))
    except ValueError:
        raise ValidationError("问卷格式有误。")
    clean = {}
    for q in task.questions:
        value = answers.get(q["key"], "") if isinstance(answers, dict) else None
        if not isinstance(value, str) or len(value) > 4000 or (q["required"] and not value.strip()):
            raise ValidationError(f"请检查「{q['title']}」，每题最多 4000 字。")
        clean[q["key"]] = value.strip()
    if set(request.FILES) != {"audio"} or len(request.FILES.getlist("audio")) != 1:
        raise ValidationError("请上传一份音频。")
    work = Submission.objects.create(assignment=task, student=request.user, answers=clean,
                                     file=check_upload(request.FILES["audio"], True))
    return JsonResponse({"id": work.id})


@endpoint()
def review(request, work_id, action):
    work = get_object_or_404(Submission.objects.select_related("assignment"), pk=work_id)
    membership(request.user, work.assignment.course_id, True)
    if action == "feedback":
        Feedback.objects.create(submission=work, teacher=request.user, content=field(request, "content", 4000))
    elif action == "favorite":
        if request.POST.get("value") == "true":
            work.favorites.add(request.user)
        else:
            work.favorites.remove(request.user)
    else:
        raise Http404
    return JsonResponse({})


def audio_target(user, kind, pk):
    if kind == "work":
        work = get_object_or_404(Submission.objects.select_related("assignment"), pk=pk)
        member = membership(user, work.assignment.course_id)
        if not member.is_admin and user.id != work.student_id:
            raise Http404
        return work.file, member, {"submission": work}
    if kind == "audio":
        task = get_object_or_404(Assignment, pk=pk)
        member = membership(user, task.course_id)
        if task.audio:
            return task.audio, member, {"assignment": task}
    raise Http404


@endpoint(["GET", "HEAD"])
def files(request, kind, pk):
    if kind == "score":
        task = get_object_or_404(Assignment, pk=pk)
        membership(request.user, task.course_id)
        file = task.score
    elif kind == "voice":
        note = get_object_or_404(Annotation.objects.select_related("parent"), pk=pk)
        root = note.parent or note
        if root.submission_id:
            audio_target(request.user, "work", root.submission_id)
        else:
            audio_target(request.user, "audio", root.assignment_id)
        file = note.voice
    else:
        file, _, _ = audio_target(request.user, kind, pk)
    if not file:
        raise Http404
    return serve(request, file)


def message_record(note):
    return {
        "id": note.id, "author": person(note.author), "teacher": note.is_teacher,
        "created": note.created_at, "content": note.content,
        "voice": attachment(note.voice, "voice", note.id), "voiceMs": note.voice_ms,
    }


def number(request, key):
    value = request.POST.get(key, "")
    if not value.isdecimal() or len(value) > 10:
        raise ValidationError("请检查所选片段或批注编号。")
    return int(value)


@endpoint(["GET", "POST"])
def annotations(request, kind, pk):
    file, member, target = audio_target(request.user, kind, pk)
    roots = Annotation.objects.filter(**target)
    if request.method == "POST":
        if "parent" in request.POST:
            parent = get_object_or_404(roots, pk=number(request, "parent"))
            target = {"parent": parent}
        else:
            start, end = number(request, "start"), number(request, "end")
            if not start < end <= duration_ms(file):
                raise ValidationError("请选择原音频时长内的有效片段。")
            target.update(start_ms=start, end_ms=end)
        content = field(request, "content", 4000, False)
        voices = request.FILES.getlist("voice")
        if (set(request.FILES) - {"voice"} or len(voices) > 1 or bool(content) == bool(voices)):
            raise ValidationError("请填写文字或发送一条语音。")
        if voices:
            target["voice"], target["voice_ms"] = voice_message(voices[0])
        Annotation.objects.create(**target, author=request.user, is_teacher=member.is_admin, content=content)

    replies = Annotation.objects.select_related("author").order_by("id")
    threads = roots.select_related("author").prefetch_related(
        Prefetch("replies", queryset=replies)
    ).order_by("start_ms", "id")
    return JsonResponse({"threads": [
        dict(message_record(note), start=note.start_ms, end=note.end_ms,
             replies=[message_record(reply) for reply in note.replies.all()])
        for note in threads
    ]})
