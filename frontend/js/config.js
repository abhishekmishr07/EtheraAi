/**
 * API base URL.
 * Since the Express backend serves the frontend from the same origin,
 * we default to window.location.origin (same host:port).
 * Override this only when using a separate deployed API.
 *   e.g., <script>window.API_BASE_URL = 'https://your-api.onrender.com';</script>
 */
window.API_BASE_URL = window.API_BASE_URL || window.location.origin;
