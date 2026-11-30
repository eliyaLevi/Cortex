# RepoGuide backend

NestJS API with TypeORM and PostgreSQL.

## Local development

Requirements: Node.js and PostgreSQL installed and running locally.

From the `backend` directory, copy the example environment file and update
`DB_PASSWORD` to match your local PostgreSQL password:

```powershell
Copy-Item .env.example .env
```

Create a PostgreSQL database named `repoguide` (for example, in pgAdmin), then
install dependencies and run the API:

```powershell
npm install
npm run start:dev
```

The API listens on `http://localhost:3000`. Check `http://localhost:3000/health`.

Database schema synchronization is disabled. Add TypeORM entities and migrations
as the application data model is introduced.

The code-indexing module splits JavaScript and TypeScript files into top-level
AST-based chunks with source paths and line numbers. To try it locally while
the server is running:

```powershell
$body = @{
  filePath = 'example.ts'
  text = "const x = 1;`n`nfunction getX() {`n  return x;`n}"
} | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:3000/code-indexing/chunks -Method Post -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 5
```

`filePath` labels the input; the API does not read a file from disk. It neither
stores nor executes the submitted code. Parsing is tolerant of syntax errors,
so this endpoint is not a syntax validator.

To analyze a public GitHub repository, replace the example names and run:

```powershell
$body = @{ owner = 'OWNER'; repo = 'REPOSITORY' } | ConvertTo-Json
Invoke-RestMethod -Uri 'http://localhost:3000/repositories/analyze' -Method Post -ContentType 'application/json' -Body $body | ConvertTo-Json -Depth 8
```

The response contains the default branch, commit SHA, file count and chunks.
Only JavaScript and TypeScript files are analyzed; `node_modules`, `dist`,
`vendor`, and `.git` directories are excluded. This initial endpoint rejects
repositories with over 80 supported files, files over 100 KB, more than 1 MB
of supported code, or a truncated GitHub file tree. It uses unauthenticated
GitHub API requests (one per file plus three for metadata), so GitHub's rate
limits may prevent analyzing large repositories.

The code is read-only and is not stored, executed, or sent to an AI service.
Embeddings, persistent indexing and semantic search are not yet implemented.

The frontend's Repositories page can also run the analysis and display its
chunks. Start the frontend with `npm run dev` from `frontend`. The frontend
uses `http://localhost:3000` by default; set `VITE_API_URL` in the frontend
environment if the backend runs at a different address, and set
`FRONTEND_ORIGIN` in the backend environment if the frontend origin differs.
