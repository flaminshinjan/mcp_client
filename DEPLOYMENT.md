# Deployment Guide

This guide covers deploying your CSV Embeddings MCP Server to production.

## Environment Setup

### Required Environment Variables

Create a `.env` file with:

```env
# PostgreSQL
PG_HOST=your_host
PG_PORT=5432
PG_DATABASE=vector_db
PG_USER=postgres
PG_PASSWORD=your_password
PG_TABLE_NAME=embeddings

# OpenAI
OPENAI_API_KEY=your_key

# Optional
SERPER_API_KEY=your_key
PORT=3030
LOG_LEVEL=info
EMBEDDING_DIMENSIONS=512
```

## Build for Production

```bash
# Build backend
npm run build

# Build frontend
npm run frontend:build
```

## Deployment Options

### Option 1: Docker (Recommended)

Create `Dockerfile`:

```dockerfile
# Backend
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3030
CMD ["node", "dist/http.js"]
```

Create `docker-compose.yml`:

```yaml
version: '3'
services:
  backend:
    build: .
    ports:
      - "3030:3030"
    env_file:
      - .env
    restart: unless-stopped
  
  frontend:
    image: node:18-alpine
    working_dir: /app
    ports:
      - "3000:3000"
    volumes:
      - ./frontend:/app
    command: sh -c "cd frontend && npm ci && npm run start"
    env_file:
      - .env
    restart: unless-stopped
```

Run:
```bash
docker-compose up -d
```

### Option 2: PM2

```bash
# Install PM2
npm install -g pm2

# Start backend
pm2 start dist/http.js --name csv-backend

# Start frontend
cd frontend
pm2 start npm --name csv-frontend -- start
cd ..

# Save config
pm2 save

# Auto-restart on reboot
pm2 startup
```

### Option 3: Railway

1. Create `railway.toml`:

```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "node dist/http.js"
restartPolicyType = "ON_FAILURE"
```

2. Push to Railway:
```bash
railway up
```

### Option 4: Vercel (Frontend)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
cd frontend
vercel
```

### Option 5: Heroku

Create `Procfile`:

```
web: node dist/http.js
```

Deploy:
```bash
heroku create
git push heroku main
```

## Security Considerations

1. **API Keys**: Never commit `.env` files
2. **HTTPS**: Use SSL/TLS in production
3. **CORS**: Configure allowed origins
4. **Rate Limiting**: Add API rate limits
5. **Authentication**: Add auth if needed
6. **Validation**: Validate all inputs
7. **Error Handling**: Don't expose internals

## Monitoring

### Logging

Winston logs to console and files:

```bash
# View logs
tail -f error.log
tail -f combined.log
```

### Health Check

Endpoint: `GET /health`

Returns: `{ "status": "ok" }`

### Metrics

Add Prometheus:

```bash
npm install prom-client
```

Example:
```typescript
import client from 'prom-client';

const register = new client.Registry();
register.setDefaultLabels({ app: 'csv-embeddings' });
client.collectDefaultMetrics({ register });

// Expose endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

## Scaling

### Horizontal Scaling

- Stateless services allow easy scaling
- Use load balancer
- Shared PostgreSQL database
- Redis for caching (optional)

### Vertical Scaling

- Increase Node.js memory
- Use cluster mode
- Optimize batch sizes

### Database Scaling

- PostgreSQL can scale with read replicas
- Use connection pooling
- Consider partitioning for large datasets

## Backup & Recovery

### Pinecone Backups

- Pinecone has automatic backups
- Export vectors if needed
- Keep CSV files as source

### Environment Variables

- Store in secure vault
- Use secrets management
- Rotate keys regularly

## Troubleshooting

### Common Issues

1. **Out of Memory**
   - Increase Node heap: `NODE_OPTIONS=--max-old-space-size=4096`
   - Optimize embedding batches

2. **API Rate Limits**
   - Add exponential backoff
   - Implement queuing
   - Use caching

3. **Connection Issues**
   - Check API keys
   - Verify network
   - Review firewall rules

4. **Index Not Ready**
   - Wait for initialization
   - Check Pinecone status
   - Review logs

## Performance Tuning

### Backend

- Cache embeddings
- Batch requests
- Use async efficiently
- Profile with clinic

### Frontend

- Code splitting
- Image optimization
- Lazy loading
- CDN for assets

### Database

- Optimize index metric
- Tune dimensions
- Balance pod size
- Monitor latency

## CI/CD

Example GitHub Actions:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npm run test
      - name: Deploy
        run: |
          # Your deployment commands
```

## Cost Optimization

- Use Pinecone serverless
- Batch embeddings
- Cache queries
- Monitor usage
- Set budget alerts

## Support

For issues:
1. Check logs first
2. Review documentation
3. Test with sample data
4. Open GitHub issue

Good luck with your deployment! 🚀

