# The API, as Render runs it. See docs/DEPLOY.md.
FROM python:3.13-slim-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends gcc pkg-config default-libmysqlclient-dev
COPY requirements.txt .
RUN pip wheel --no-cache-dir --wheel-dir /wheels -r requirements.txt

FROM python:3.13-slim-bookworm
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
RUN apt-get update \
    && apt-get install -y --no-install-recommends libmariadb3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /wheels /wheels
RUN pip install --no-cache-dir /wheels/* && rm -rf /wheels
WORKDIR /app
COPY . .
RUN SECRET_KEY=only-for-this-step python manage.py collectstatic --noinput \
    && useradd --system app
USER app
# One process, so that rate limits are counted in one place.
CMD ["sh", "-c", "python manage.py prepare_server && exec gunicorn config.wsgi --bind 0.0.0.0:${PORT:-10000} --workers 1 --threads 8 --timeout 120 --worker-tmp-dir /dev/shm --access-logfile -"]
