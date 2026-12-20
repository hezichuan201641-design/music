import io
import json
import tempfile
import wave

import av
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from PIL import Image

from .models import Assignment, Course, Submission


def recording(seconds=1):
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wav:
        wav.setparams((1, 2, 16000, 0, "NONE", ""))
        wav.writeframes(b"\0\0" * 16000 * seconds)
    return SimpleUploadedFile("练习.wav", buf.getvalue(), "audio/wav")


def register(name):
    client = Client()
    response = client.post("/api/account/register", {"name": name, "username": name, "password": "pass-1234"})
    assert response.status_code == 200, response.content
    return client


class TeachingTests(TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.enterContext(self.settings(MEDIA_ROOT=tmp.name, PASSWORD_HASHERS=[
            "django.contrib.auth.hashers.MD5PasswordHasher"
        ]))
        self.teacher, self.helper, self.student, self.other = map(register, ("老师甲", "老师乙", "学生甲", "学生乙"))
        self.teacher.post("/api/spaces/create", {"name": "合奏课"})
        self.space = Course.objects.get()
        self.url = f"/api/spaces/{self.space.pk}"
        for client in (self.student, self.other, self.helper):
            code = self.space.teacher_code if client == self.helper else self.space.student_code
            self.assertEqual(client.post("/api/spaces/join", {"code": code, "teacher": "true"}).status_code, 200)
        result = self.teacher.post(self.url + "/tasks", {"title": "二重奏", "audio": recording()})
        self.assertEqual(result.status_code, 200, result.content)
        self.submit = f"/api/tasks/{result.json()['id']}/submit"
        self.answers = json.dumps({"plan": "轻一点", "idea": "听见另一个声部"})

    def upload(self):
        response = self.student.post(self.submit, {"audio": recording(), "answers": self.answers})
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()["id"]

    def test_reviews_files_and_privacy(self):
        pk = self.upload()
        url = f"/api/works/{pk}"
        file = f"/api/files/work/{pk}"
        for client in (self.teacher, self.helper):
            self.assertEqual(client.post(url + "/feedback", {"content": "放松手腕"}).status_code, 200)
        self.helper.post(url + "/favorite", {"value": "true"})
        def first(client):
            return client.get(self.url).json()["tasks"][0]["works"][0]
        self.assertTrue(first(self.helper)["favorite"])
        self.assertFalse(first(self.teacher)["favorite"])
        self.assertEqual(len(first(self.student)["feedback"]), 2)
        self.assertEqual(first(self.teacher)["answers"]["plan"], "轻一点")
        self.helper.post(url + "/favorite", {"value": "false"})
        self.assertFalse(first(self.helper)["favorite"])
        part = self.helper.get(file, HTTP_RANGE="bytes=1-3")
        self.assertEqual(part.status_code, 206)
        self.assertEqual(b"".join(part.streaming_content), b"IFF")
        self.assertEqual(b"".join(self.student.get(file + "?download").streaming_content), recording().read())
        self.assertEqual(self.other.get(file).status_code, 404)
        self.assertEqual(Client().get(file).status_code, 401)
        self.assertEqual(self.other.get(self.url).json()["tasks"][0]["works"], [])
        self.assertNotIn("teacherCode", self.student.get(self.url).json())
        self.assertEqual(self.student.post(url + "/feedback", {"content": "abc"}).status_code, 404)
        self.assertEqual(self.student.post(self.url + "/tasks").status_code, 404)
        self.assertEqual(self.teacher.post(self.submit).status_code, 404)
        self.upload()
        self.assertEqual(Submission.objects.count(), 2)

    def test_membership_and_codes(self):
        new = self.student.post("/api/spaces/create", {"name": "新课"}).json()["id"]
        url = f"/api/spaces/{new}"
        self.assertTrue(self.student.get(url).json()["teacher"])
        self.assertEqual(self.teacher.get(url).status_code, 404)
        self.assertEqual(self.student.get(url).json()["tasks"], [])
        self.assertEqual(len(self.student.get("/api/session").json()["spaces"]), 2)
        old = self.student.get(url).json()["studentCode"]
        self.student.post(url + "/codes", {"role": "student"})
        self.assertEqual(self.other.post("/api/spaces/join", {"code": old}).status_code, 400)
        self.assertEqual(self.student.post("/api/spaces/join", {"code": self.space.teacher_code}).status_code, 400)
        self.assertEqual(self.student.post(self.url + "/codes", {"role": "teacher"}).status_code, 404)

    def test_media_and_form_validation(self):
        self.assertEqual(self.teacher.post(self.url + "/tasks", {"title": "无附件"}).status_code, 400)
        self.assertEqual(self.student.post(self.submit, {"answers": "{}","audio": recording()}).status_code, 400)
        buf = io.BytesIO()
        with av.open(buf, "w", format="mp4") as video:
            stream = video.add_stream("mpeg4", rate=24)
            stream.width = stream.height = 32
            video.mux(stream.encode(av.VideoFrame(32, 32, "yuv420p")))
            video.mux(stream.encode())
        for filename, content in [("a.wav", b"fake"), ("x.m4a", buf.getvalue()), ("v.mp4", buf.getvalue())]:
            response = self.student.post(self.submit, {"answers": self.answers,
                                         "audio": SimpleUploadedFile(filename, content)})
            self.assertEqual(response.status_code, 400, response.content)
        self.assertFalse(Submission.objects.exists())
        self.assertEqual(self.teacher.post(self.url + "/tasks", {"title": "谱例",
                         "score": SimpleUploadedFile("谱例.pdf", b"%PDF-1.7")}).status_code, 200)
        self.assertEqual(Assignment.objects.count(), 2)

    def test_jpeg_score_variants(self):
        frame = Image.new("RGB", (32, 24), "white")
        for fmt, names, options in [
            ("MPO", ["相机.JPG", "多图.jpeg", "照片.mpo"], {"save_all": True, "append_images": [frame]}),
            ("JPEG", ["扫描.jpg", "渐进.JPEG", "曲谱.jfif", "曲谱.jpe"], {"progressive": True}),
        ]:
            buf = io.BytesIO()
            frame.save(buf, format=fmt, **options)
            with Image.open(buf) as image:
                self.assertEqual(image.format, fmt)
            for name in names:
                with self.subTest(name=name):
                    response = self.teacher.post(self.url + "/tasks", {
                        "title": "照片谱例", "score": SimpleUploadedFile(name, buf.getvalue()),
                    })
                    self.assertEqual(response.status_code, 200, response.content)
                    url = f"/api/files/score/{response.json()['id']}"
                    preview = self.student.get(url)
                    self.assertEqual(preview["Content-Type"], "image/jpeg")
                    self.assertEqual(b"".join(preview.streaming_content), buf.getvalue())

    def test_invalid_score_images(self):
        buf = io.BytesIO()
        Image.new("RGB", (32, 24)).save(buf, format="PNG")
        for name, data in [("错误.jpg", buf.getvalue()), ("伪装.JPG", b"not a picture")]:
            response = self.teacher.post(self.url + "/tasks", {
                "title": "图片格式错误", "score": SimpleUploadedFile(name, data),
            })
            self.assertEqual(response.status_code, 400)
        self.assertEqual(Assignment.objects.count(), 1)

    @override_settings(FILE_UPLOAD_MAX_MEMORY_SIZE=1024)
    def test_disk_uploads_score_and_audio(self):
        picture = io.BytesIO()
        Image.new("RGB", (80, 40), "white").save(picture, format="PNG")
        response = self.teacher.post(self.url + "/tasks", {
            "title": "器乐合奏", "audio": recording(),
            "score": SimpleUploadedFile("曲谱.png", picture.getvalue()),
        })
        self.assertEqual(response.status_code, 200, response.content)
        task = self.student.get(self.url).json()["tasks"][0]
        for kind, expected in (("score", picture.getvalue()), ("audio", recording().read())):
            url = task[kind]["url"]
            self.assertEqual(b"".join(self.student.get(url).streaming_content), expected)
            self.assertEqual(register("未加入" + kind).get(url).status_code, 404)
        self.upload()

    def test_frozen_questions_and_multiple_spaces(self):
        from unittest.mock import patch
        new_question = {"key": "new", "title": "新题目", "hint": "", "required": True}
        with patch("classroom.questionnaire.QUESTIONS", [new_question]):
            self.teacher.post(self.url + "/tasks", {"title": "新问卷", "audio": recording()})
        new, old = self.student.get(self.url).json()["tasks"]
        self.assertEqual(new["questions"], [new_question])
        self.assertNotEqual(old["questions"], new["questions"])
        self.upload()
        self.teacher.post("/api/spaces/create", {"name": "第二个空间"})
        second = Course.objects.exclude(pk=self.space.pk).get()
        for user, code in ((self.helper, second.teacher_code), (self.student, second.student_code)):
            self.assertEqual(user.post("/api/spaces/join", {"code": code}).status_code, 200)
            self.assertEqual(len(user.get("/api/session").json()["spaces"]), 2)
            self.assertEqual(user.get(f"/api/spaces/{second.pk}").json()["tasks"], [])

    def test_csrf_and_session(self):
        client = Client(enforce_csrf_checks=True)
        data = {"username": "学生甲", "password": "pass-1234"}
        self.assertEqual(client.post("/api/account/login", data).status_code, 403)
        token = client.get("/api/session").json()["csrf"]
        result = client.post("/api/account/login", data, HTTP_X_CSRFTOKEN=token).json()
        self.assertEqual(result["user"]["name"], "学生甲")
        client.post("/api/account/logout", HTTP_X_CSRFTOKEN=result["csrf"])
        self.assertEqual(client.get(self.url).status_code, 401)

    def test_private_annotations_and_replies(self):
        url = f"/api/files/work/{self.upload()}/annotations"
        other_url = f"/api/files/work/{self.upload()}/annotations"
        payload = {"start": 20, "end": 930, "content": " 这里怎么衔接？ ", "teacher": "true"}
        note = self.student.post(url, payload).json()["threads"][0]
        self.assertEqual((note["start"], note["end"]), (20, 930))
        self.assertEqual(note["author"]["name"], "学生甲")
        self.assertFalse(note["teacher"])
        self.assertTrue(note["created"])
        reply = {"parent": note["id"], "voice": recording()}
        thread = self.helper.post(url, reply).json()["threads"][0]
        message = thread["replies"][0]
        self.assertTrue(message["teacher"])
        self.assertEqual(message["author"]["name"], "老师乙")
        self.assertEqual(message["voiceMs"], 1000)
        voice = message["voice"]["url"]
        for client in (self.student, self.teacher, self.helper):
            self.assertEqual(client.get(url).json()["threads"], [thread])
            part = client.get(voice, HTTP_RANGE="bytes=0-3")
            self.assertEqual(b"".join(part.streaming_content), b"RIFF")
        task = self.student.get(self.url).json()["tasks"][0]
        self.assertEqual([w["annotations"] for w in task["works"]], [0, 1])
        self.assertEqual(self.other.get(self.url).json()["tasks"][0]["annotations"], 0)
        answer = {"parent": note["id"], "content": "明白了"}
        for client in (self.other, register("旁听者")):
            self.assertEqual(client.get(url).status_code, 404)
            self.assertEqual(client.post(url, payload).status_code, 404)
            self.assertEqual(client.post(url, answer).status_code, 404)
            self.assertEqual(client.get(voice + "?download").status_code, 404)
        self.assertEqual(Client().get(voice).status_code, 401)
        self.assertEqual(self.student.post(other_url, answer).status_code, 404)
        self.assertEqual(self.teacher.post(url, dict(answer, parent=message["id"])).status_code, 404)
        self.assertEqual(len(self.student.post(url, answer).json()["threads"][0]["replies"]), 2)

    def test_shared_demo_annotations(self):
        url = f"/api/files/audio/{Assignment.objects.get().pk}/annotations"
        note = self.teacher.post(url, {"start": 0, "end": 1000, "voice": recording()}).json()["threads"][0]
        self.assertEqual(self.other.get(note["voice"]["url"]).status_code, 200)
        self.student.post(url, {"parent": note["id"], "content": "弱起"})
        self.other.post(url, {"start": 50, "end": 120, "content": "跟着呼吸"})
        threads = self.helper.get(url).json()["threads"]
        self.assertEqual(len(threads), 2)
        self.assertEqual(self.student.get(self.url).json()["tasks"][0]["annotations"], 2)
        self.assertEqual(threads[0]["replies"][0]["content"], "弱起")
        outsider = register("其他空间")
        self.assertEqual(outsider.get(url).status_code, 404)
        self.assertEqual(outsider.get(note["voice"]["url"]).status_code, 404)
        self.assertEqual(outsider.post(url, {"parent": note["id"], "content": "x"}).status_code, 404)
        task = self.teacher.post(self.url + "/tasks", {
            "title": "无音频", "score": SimpleUploadedFile("谱例.pdf", b"%PDF-1.7")
        }).json()["id"]
        for kind in ("audio", "score", "voice"):
            self.assertEqual(self.teacher.get(f"/api/files/{kind}/{task}/annotations").status_code, 404)

    def test_annotation_validation(self):
        url = f"/api/files/work/{self.upload()}/annotations"
        video = io.BytesIO()
        with av.open(video, "w", format="mp4") as container:
            stream = container.add_stream("mpeg4", rate=24)
            stream.width = stream.height = 32
            container.mux(stream.encode(av.VideoFrame(32, 32, "yuv420p")))
            container.mux(stream.encode())
        for fields in [
            {"start": -1}, {"start": "NaN"}, {"end": 0}, {"end": 1001}, {"start": 999},
            {"content": "  "}, {"content": "x" * 4001}, {"voice": recording()},
            {"content": "", "voice": SimpleUploadedFile("录音.webm", b"broken")},
            {"content": "", "voice": SimpleUploadedFile("录音.mp4", video.getvalue())},
            {"content": "", "voice": [recording(), recording()]},
            {"content": "", "voice": recording(61)},
        ]:
            payload = {"start": 0, "end": 900, "content": "测试", **fields}
            self.assertEqual(self.student.post(url, payload).status_code, 400, fields)
        self.assertEqual(self.teacher.get(url).json()["threads"], [])
