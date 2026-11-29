# CareerPilot AWS Deployment Guide (EC2 + MongoDB Atlas + S3)

## 1. Prerequisites
- AWS EC2 instance (Ubuntu 24.04 LTS, `t3.small` or larger) with Docker and Docker Compose plugin installed.
- MongoDB Atlas cluster with EC2 public IP (or VPC peering) whitelisted in Network Access.
- AWS S3 bucket (private) for resume PDF storage with an IAM user/role granting `s3:PutObject`, `s3:GetObject`, and `s3:DeleteObject` scoped to `arn:aws:s3:::<bucket>/resumes/*`.
- Optional: Google Gemini API key (`GEMINI_API_KEY`) for LLM-enriched study plans and interview analysis.

## 2. Environment Configuration
On the EC2 host, create `server/.env` from `server/.env.example`:
- Set `NODE_ENV=production`
- Set `MONGO_URI=<your-atlas-uri>` and `ALLOW_IN_MEMORY_DB=false`
- Set `JWT_SECRET` to a cryptographically strong 32+ character string
- Set `CLIENT_URL=https://your-domain.com` (and `COOKIE_SECURE=true` once TLS is enabled)
- Configure `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_S3_BUCKET`

## 3. Container Deployment
```bash
git clone <your-repo-url> careerpilot
cd careerpilot
docker compose up -d --build
```

Verify API health:
```bash
curl -f http://localhost:5000/api/health
```

## 4. Reverse Proxy & TLS
- Place Nginx or an AWS Application Load Balancer in front of port `8080` (client) and terminate TLS with ACM or Let's Encrypt (`certbot`).
- Ensure Security Group inbound rules expose only ports `80` and `443` publicly (keep `5000` internal to Docker / localhost).
