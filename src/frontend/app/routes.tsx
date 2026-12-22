import type { RouteObject } from "react-router";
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
  // Admin lives outside the public layout and in its own chunk: public visitors never download it.
  {
    path: "/lfs",
    lazy: async () => ({ Component: (await import("../admin/AdminApp")).AdminApp }),
  },
];
