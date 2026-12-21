import type { RouteObject } from "react-router";
import { AdminPage } from "./AdminPage";
import { HomePage } from "./HomePage";
import { Layout } from "./Layout";
import { NotFoundPage } from "./NotFoundPage";

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  // Admin lives outside the public layout: no public navbar, no section links.
  { path: "/lfs", element: <AdminPage /> },
];
