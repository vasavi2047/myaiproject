# MarketPulse API Conventions

## Base path
All application endpoints use the proposed prefix `/api/v1`.

## Request/response
- Use JSON for normal API bodies.
- Use standard HTTP methods and status codes.
- Validate path parameters, query parameters and request bodies.
- List endpoints should support page, limit, sort, search and validated filters where relevant.
- Include pagination metadata with list responses.
- Return only fields the caller is authorized to view.

## Error format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "details": [{ "field": "email", "message": "Enter a valid email address." }]
  }
}
```

## Security
- Authenticate protected requests.
- Enforce role and record-level access in backend middleware/services.
- Never trust client-supplied role or user identity.
- Do not return password hashes or secrets.
- Use environment variables for credentials and explicit CORS origins.
- Apply rate limits to login and public activity ingestion.
- Use HTTPS in deployed environments.
- Authenticate Socket.IO connections and derive recipient rooms from verified identity.

## Initial endpoint catalogue
See [LLD](../architecture/LLD.md#2-api-conventions) for the proposed endpoint list. Exact request/response schemas and role matrix will be added as implementation issues are approved.
