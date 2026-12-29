FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --system --uid 10001 app && chown -R app /app
USER app
ENV PORT=8080
# 2 workers x 4 threads suits a 1 vCPU Cloud Run instance; timeout allows 28 MB uploads on slow links.
CMD exec gunicorn config.wsgi:application --bind :$PORT --workers 2 --threads 4 --timeout 120 --access-logfile -
