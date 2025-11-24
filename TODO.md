# Task List for Calls Feature Verification and Implementation

## Frontend Verification and Testing
- [ ] Verify calls/video call UI routing and tab navigation in src/App.jsx
- [ ] Test calls API methods in frontend/src/services/api.js usage and correctness
- [ ] Test frontend websocket connection and event handling related to calls in frontend/src/services/websocket.js
- [ ] Enhance websocket event subscription and handling for calls if missing

## Backend Calls Feature Implementation
- [ ] Implement REST API views in backend/apps/calls/views.py for all calls endpoints used by frontend (initiate, accept, reject, end, signaling, toggle audio/video, history, credits)
- [ ] Register backend calls URLs in backend/apps/calls/urls.py corresponding to the views
- [ ] Create Django Channels websocket consumer for real-time calls (signaling, call events) in backend/apps/calls/consumers.py
- [ ] Implement authentication and token validation on calls websocket connections
- [ ] Include async database calls (using database_sync_to_async) for call data management and states

## Integration Testing and Corrections
- [ ] Run integration tests covering frontend calls API usage and UI behavior
- [ ] Run websocket functional tests for calls real-time events and signaling
- [ ] Fix any issues found during testing and verify fixes

## Documentation and Reporting
- [ ] Document verification results, test outcomes, and any fixes performed
- [ ] Provide recommendations for finalizing calls backend, enhancing frontend websocket calls integration, and testing strategy

---

This TODO.md will be updated as tasks are completed to track progress.
