"""新发布的任务使用这里的题目。已发布任务保留当时的问卷。"""

QUESTIONS = [
    {"key": "plan", "title": "演奏处理方案", "hint": "你在哪些小节调整了力度、节奏或音色？", "required": True},
    {"key": "idea", "title": "设计思路", "hint": "为什么这样处理？你希望与其他声部怎样配合？", "required": True},
    {"key": "question", "title": "遇到的困惑", "hint": "哪些地方还拿不准，希望老师重点听一听？", "required": False},
]


def questionnaire():
    return QUESTIONS
