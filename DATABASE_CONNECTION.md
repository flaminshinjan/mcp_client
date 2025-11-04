# Database Connection Guide

## PostgreSQL Database Connection Details

**Database:** `vector_db`  
**Host:** `localhost`  
**Port:** `5432`  
**User:** `postgres`  
**Password:** `postgres`

## Tables

### 1. `csv_data` - Raw CSV data
- Contains all CSV records with original columns
- Columns: fullName, title, linkedIn, signals, emails, phoneNumbers, companyName, companyWebsite, companyLinkedin, id, created_at

### 2. `embeddings` - Vector embeddings
- Contains embeddings for semantic search
- Columns: id, content, embedding (vector), metadata (jsonb), created_at

## GUI Tools for macOS

### Option 1: TablePlus (Recommended)
```bash
brew install --cask tableplus
```
Then open TablePlus and create a new PostgreSQL connection with the details above.

### Option 2: pgAdmin
```bash
brew install --cask pgadmin4
```

### Option 3: DBeaver (Free)
```bash
brew install --cask dbeaver-community
```

### Option 4: VS Code Extension
Install "PostgreSQL" extension by Chris Kolkman in VS Code

## Quick View via Command Line

```bash
# View all tables
psql -d vector_db -c "\dt"

# View csv_data table structure
psql -d vector_db -c "\d csv_data"

# View sample records
psql -d vector_db -c "SELECT * FROM csv_data LIMIT 5;"

# View embeddings table
psql -d vector_db -c "\d embeddings"

# Count records
psql -d vector_db -c "SELECT COUNT(*) FROM csv_data;"
psql -d vector_db -c "SELECT COUNT(*) FROM embeddings;"
```

