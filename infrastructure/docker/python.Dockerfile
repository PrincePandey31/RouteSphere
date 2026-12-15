FROM python:3.12-slim
WORKDIR /app
ENV PYTHONPATH=/app/services PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --timeout 120 --retries 10 -r requirements.txt && useradd -m -u 10001 appuser
COPY --chown=appuser:appuser services services
USER appuser

