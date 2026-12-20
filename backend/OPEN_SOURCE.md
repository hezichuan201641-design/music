# 开源基础

- [SchoolCMS](https://github.com/KunalSharma2984/SchoolCMS/blob/98b3aecf3b851488ce6e0d16debd4c524204a837/courses/models.py) 的课程作业模型采用 MIT 许可，原文见 LICENSE.SchoolCMS。classroom/models.py 沿用并修改 Assignment 和 Submission。将单教师课程换成多成员教学空间，将分数、单次提交和单条评语改为音频、问卷、历次提交及多位教师的独立反馈。没有沿用上游模板前端。
- [django-organizations](https://github.com/bennylope/django-organizations) 提供组织账户、成员、所有权关系和成员管理。通过它的四个抽象模型实现独立教学空间表，教师是各空间自己的管理员，按身份发放邀请码。
- [Django](https://www.djangoproject.com/) 提供登录、密码哈希、会话、CSRF、迁移及 SQLite ORM。具体 Python 依赖版本见 requirements.txt。
