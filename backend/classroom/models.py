"""Assignment and Submission adapted from SchoolCMS (see LICENSE.SchoolCMS)."""
import secrets
import uuid

from django.conf import settings
from django.db import models
from organizations.abstract import (
    AbstractOrganization, AbstractOrganizationUser,
    AbstractOrganizationOwner, AbstractOrganizationInvitation,
)

from .questionnaire import questionnaire


def student_code():
    return "S" + secrets.token_hex(5).upper()


def teacher_code():
    return "T" + secrets.token_hex(7).upper()


def private_path(instance, filename):
    return f"{uuid.uuid4().hex}/{filename}"


class Course(AbstractOrganization):
    student_code = models.CharField(max_length=16, unique=True, default=student_code)
    teacher_code = models.CharField(max_length=16, unique=True, default=teacher_code)


class Enrollment(AbstractOrganizationUser):
    """is_admin 只代表当前教学空间的教师身份。"""


class CourseOwner(AbstractOrganizationOwner):
    pass


class CourseInvitation(AbstractOrganizationInvitation):
    pass


class Assignment(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="assignments")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    score = models.FileField(upload_to=private_path, blank=True, max_length=255)
    audio = models.FileField(upload_to=private_path, blank=True, max_length=255)
    questions = models.JSONField(default=questionnaire)

    def __str__(self):
        return f"{self.title} ({self.course.name})"


class Submission(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="submissions",
    )
    answers = models.JSONField()
    file = models.FileField(upload_to=private_path, max_length=255)
    submitted_at = models.DateTimeField(auto_now_add=True)
    favorites = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name="favorites")

    def __str__(self):
        return f"{self.student.username} – {self.assignment.title}"


class Feedback(models.Model):
    submission = models.ForeignKey(Submission, on_delete=models.CASCADE, related_name="feedback")
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class Annotation(models.Model):
    assignment = models.ForeignKey(Assignment, null=True, on_delete=models.CASCADE)
    submission = models.ForeignKey(Submission, null=True, on_delete=models.CASCADE)
    parent = models.ForeignKey("self", null=True, on_delete=models.CASCADE, related_name="replies")
    start_ms = models.PositiveIntegerField(null=True)
    end_ms = models.PositiveIntegerField(null=True)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    is_teacher = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)
    content = models.TextField(blank=True)
    voice = models.FileField(upload_to=private_path, blank=True, max_length=255)
    voice_ms = models.PositiveIntegerField(null=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                name="annotation_range_or_reply",
                condition=(
                    models.Q(parent__isnull=True, start_ms__isnull=False, end_ms__isnull=False,
                             end_ms__gt=models.F("start_ms"))
                    & (models.Q(assignment__isnull=False) ^ models.Q(submission__isnull=False))
                ) | models.Q(parent__isnull=False, start_ms__isnull=True, end_ms__isnull=True,
                             assignment__isnull=True, submission__isnull=True),
            ),
            models.CheckConstraint(
                name="annotation_text_or_voice",
                condition=(models.Q(voice="", voice_ms__isnull=True) & ~models.Q(content=""))
                | (models.Q(content="", voice_ms__isnull=False, voice_ms__gt=0) & ~models.Q(voice="")),
            ),
        ]
