#!/bin/bash
echo "📊 PostgreSQL Tables in vector_db"
echo ""
echo "=== csv_data table (Raw CSV data) ==="
psql -d vector_db -c "SELECT COUNT(*) as total_records FROM csv_data;"
echo ""
echo "Sample records:"
psql -d vector_db -c 'SELECT "fullName", title, "companyName" FROM csv_data LIMIT 5;'
echo ""
echo "=== embeddings table (Vector embeddings) ==="
psql -d vector_db -c "SELECT COUNT(*) as total_vectors FROM embeddings;"
echo ""
echo "Sample embeddings:"
psql -d vector_db -c "SELECT id, LEFT(content, 50) as content_preview FROM embeddings LIMIT 3;"
