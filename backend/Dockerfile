FROM python:3.12-slim-bookworm
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 DATA_DIR=/data
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && python -c "import av, PIL.Image" \
    && useradd --system --user-group --uid 10001 --create-home classroom \
    && mkdir /data && chown classroom:classroom /data
COPY . .
USER classroom
EXPOSE 8100
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn classroom.wsgi:application --bind 0.0.0.0:8100 --workers 1 --threads 4 --timeout 180 --no-control-socket"]
