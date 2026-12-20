import io
import re
import wave
from itertools import chain
from pathlib import Path

import av
from PIL import Image
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.http import FileResponse, HttpResponse, StreamingHttpResponse
from django.utils.http import content_disposition_header

AUDIO = {
    ".mp3": ("audio/mpeg", "mp3"), ".wav": ("audio/wav", "wav"),
    ".m4a": ("audio/mp4", "mov"), ".flac": ("audio/flac", "flac"),
    ".ogg": ("audio/ogg", "ogg"),
}
SCORES = {
    ".jpg": "JPEG", ".jpeg": "JPEG", ".jpe": "JPEG", ".jfif": "JPEG", ".mpo": "JPEG",
    ".png": "PNG", ".pdf": "PDF",
}
PIXEL_ERROR = "谱例图片超过 4000 万像素，请缩小图片尺寸后再上传。"


def open_audio(file, *, voice=False):
    formats = "mp3,wav,mov,flac,ogg" + (",matroska,webm" if voice else "")
    return av.open(file, options={"format_whitelist": formats, "protocol_whitelist": ""})


def duration_ms(file):
    try:
        with file.open("rb") as data, open_audio(data) as source:
            stream = source.streams.audio[0]
            if stream.duration:
                return round(stream.duration * stream.time_base * 1000)
            if source.duration:
                return round(source.duration * 1000 / av.time_base)
            return round(sum(frame.samples / frame.sample_rate for frame in source.decode(audio=0)) * 1000)
    except (OSError, ValueError, IndexError, av.FFmpegError):
        raise ValidationError("无法读取原音频时长。")


def voice_message(file):
    if not 0 < file.size <= 10 * 1024**2:
        raise ValidationError("语音文件须为非空音频且不超过 10 MB。")
    # Browser recorders produce different containers, sometimes without duration metadata.
    rate = 24000
    output = io.BytesIO()
    try:
        with open_audio(file, voice=True) as source, wave.open(output, "wb") as wav:
            wav.setparams((1, 2, rate, 0, "NONE", ""))
            if len(source.streams.audio) != 1 or source.streams.video:
                raise ValidationError("请使用单音轨、无视频的语音文件。")
            resampler = av.AudioResampler(format="s16", layout="mono", rate=rate)
            for frame in chain(source.decode(audio=0), [None]):
                for chunk in resampler.resample(frame):
                    if wav.getnframes() + chunk.samples > 60 * rate:
                        raise ValidationError("语音留言最长 60 秒。")
                    wav.writeframesraw(bytes(chunk.planes[0])[:chunk.samples * 2])
            length = round(wav.getnframes() * 1000 / rate)
            if length < 200:
                raise ValidationError("语音太短，请重新录制。")
    except (OSError, ValueError, EOFError, av.FFmpegError):
        raise ValidationError("无法读取语音，请重新录制或选择可播放的音频。")
    return ContentFile(output.getvalue(), name="语音留言.wav"), length


def check_upload(file, audio):
    if not file or not 0 < file.size <= 100 * 1024**2 or len(file.name) > 180:
        raise ValidationError("请上传非空文件，大小不超过 100 MB，文件名不超过 180 个字符。")
    ext = Path(file.name).suffix.lower()
    try:
        if audio:
            if ext not in AUDIO:
                raise ValidationError("录音支持 MP3、WAV、M4A、FLAC 或 OGG。")
            # Restrict demuxers and protocols before probing untrusted media.
            with open_audio(file) as source:
                if (AUDIO[ext][1] not in source.format.name.split(",")
                        or not source.streams.audio
                        or any(not stream.disposition & av.stream.Disposition.attached_pic
                               for stream in source.streams.video)
                        or next(source.decode(audio=0), None) is None):
                    raise ValidationError("请上传可播放的纯音频文件，不能含视频轨道。")
        elif ext == ".pdf":
            if not file.read(5) == b"%PDF-":
                raise ValidationError("谱例不是有效的 PDF。")
        elif ext in SCORES:
            # Pillow's JPEG decoder can return MPO for multi-image camera JPEGs.
            with Image.open(file, formats=[SCORES[ext]]) as image:
                if image.width * image.height > 40_000_000:
                    raise ValidationError(PIXEL_ERROR)
                if SCORES[ext] == "JPEG":
                    # JPEG verify() alone does not decode the primary image.
                    image.draft("RGB", (1024, 1024))
                    image.load()
                else:
                    image.verify()
        else:
            raise ValidationError("谱例支持 PDF、JPG 或 PNG。")
    except Image.DecompressionBombError:
        raise ValidationError(PIXEL_ERROR)
    except (OSError, ValueError, EOFError, SyntaxError, av.FFmpegError):
        raise ValidationError("无法读取文件，请确认格式与扩展名一致，且文件未损坏。")
    finally:
        file.seek(0)
    return file


def segment(file, start, count):
    with file.open("rb") as stream:
        stream.seek(start)
        while count:
            data = stream.read(min(65536, count))
            if not data:
                break
            count -= len(data)
            yield data


def serve(request, file):
    name = Path(file.name).name
    ext = Path(name).suffix.lower()
    attachment = "download" in request.GET or ext == ".pdf"
    mime = AUDIO[ext][0] if ext in AUDIO else "image/" + SCORES[ext].lower()
    if ext == ".pdf":
        mime = "application/pdf"
    size = file.size
    match = re.fullmatch(r"bytes=(\d{0,18})-(\d{0,18})", request.headers.get("Range", ""))
    if match and any(match.groups()):
        left, right = match.groups()
        start = int(left) if left else max(0, size - int(right))
        end = min(size - 1, int(right)) if left and right else size - 1
        if start > end:
            return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})
        length = end - start + 1
        response = StreamingHttpResponse(segment(file, start, length), status=206, content_type=mime)
        response["Content-Range"] = f"bytes {start}-{end}/{size}"
        response["Content-Length"] = length
    else:
        response = FileResponse(file.open("rb"), content_type=mime)
    response["Content-Disposition"] = content_disposition_header(attachment, name)
    response["Accept-Ranges"] = "bytes"
    response["Cache-Control"] = "private, no-store"
    return response
