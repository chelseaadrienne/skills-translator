# Skills Translator - Project TODO

## Database & Schema
- [x] Design and implement database schema for interviews, messages, skills, and translations
- [x] Create migrations for all tables
- [x] Add query helpers in server/db.ts

## Chatbot & Interview Logic
- [x] Implement AI interview system that asks contextual questions about work experience
- [x] Create interview flow management (start, continue, complete interview)
- [x] Implement skills extraction from user responses
- [x] Build skills translation engine to map skills across industries
- [x] Add conversation history persistence

## Backend API (tRPC Procedures)
- [x] Create interview router with start, continue, and complete procedures
- [ ] Create export router for generating resume-friendly formats
- [ ] Add user profile management procedures

## Frontend - Design & Layout
- [x] Design elegant color palette and typography system
- [x] Create responsive layout structure
- [x] Set up global styling with Tailwind CSS 4

## Frontend - Chat Interface
- [x] Build chat message component with elegant styling
- [x] Create chat input with send functionality
- [x] Implement message history display
- [x] Add loading states and typing indicators
- [x] Handle streaming responses from AI

## Frontend - Skills Dashboard
- [x] Create skills display organized by target industry
- [x] Build skill cards showing original and translated skills
- [x] Add industry filter/navigation
- [x] Display proficiency levels and confidence scores

## Frontend - User Features
- [ ] Build user profile page
- [ ] Create interview history view
- [ ] Implement skills export functionality (PDF/Word formats)
- [x] Add ability to start new interview

## Frontend - Pages & Navigation
- [x] Create landing/home page
- [x] Build chat/interview page
- [x] Create skills dashboard page
- [ ] Add user profile page
- [x] Implement navigation between pages

## Testing
- [ ] Write vitest tests for interview logic
- [ ] Write vitest tests for skills translation
- [ ] Write vitest tests for export functionality
- [ ] Test authentication flow

## Deployment & Polish
- [ ] Verify all features work end-to-end
- [ ] Test responsive design on mobile
- [ ] Optimize performance
- [ ] Create checkpoint for deployment
