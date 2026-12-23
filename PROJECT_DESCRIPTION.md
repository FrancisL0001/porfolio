# Project Design 

## Design Goals

- Main page should be accessible to everyone, including those with disabilities. This includes providing alternative text for images, ensuring sufficient color contrast, and making sure the site is navigable via keyboard.

- I also want a phantom page, accessed with /lfs in the url, that contains the admin panel for the site, like a CMS, with functionalities like adding, editing, and deleting projects, experiences and education; and managing messages sent through the contact form. This page should be hidden from the main navigation and only accessible to those who know the URL, and still require a password, with schema check against prompt injection and other authentication risks. This section can be relatively simple, but should be functional and secure. 

- The page should be built with React in the frontend and FastAPI in the backend with a focus on performance and scalability. The design should be responsive and work well on both desktop and mobile devices.

- The repo should avoid unnecessary bloat both in code and dependencies, with good modularization and separation of concerns. The code should be well-documented and follow best practices for React and FastAPI development.

## Repo Structure

- `src/`: Contains the source code for the project.
    - frontend/
      - `components/`: Reusable UI components.
      - `pages/`: Page components for the application.
      - `styles/`: Global styles and theme settings.
    - backend/
      - `api/`: FastAPI routes and endpoints.
- `public/`: Static assets like images and fonts.
- `tests/`: Unit and integration tests for the application.
- `package.json`: Project metadata and dependencies.
- `README.md`: Project documentation and setup instructions.

### Visualization of repo structure

```
project-root/
├── src/
│   ├── frontend/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/
│   ├── backend/
│   │   ├── api/
├── public/
├── tests/
├── package.json
├── README.md
```

## Project Features
- No authentication required for the main page, but the admin panel should be password protected.
- Project creation, editing, and deletion.
- Experience sharing and management.
- Education: degrees, programs and online courses (e.g. a CodePath course or a future master's) with relevant coursework, managed from /lfs. Shown between About and Experience as simple stacked cards, newest first; an end month not yet passed reads as "Expected".
- Contact form for user inquiries.
- Admin panel for content management.
- Responsive design for both desktop and mobile devices.
- Thinking of a database schema that can handle projects, experiences, education, and messages efficiently. This could be a relational database like PostgreSQL.
- Dark and Light mode.
