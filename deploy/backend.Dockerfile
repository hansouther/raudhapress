FROM python:3.11-slim
WORKDIR /app/backend
COPY deploy/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/server.py backend/storage.py ./
ENV LOCAL_STORAGE_DIR=/app/backend/storage_data
RUN mkdir -p storage_data
EXPOSE 8001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001", "--workers", "2"]
