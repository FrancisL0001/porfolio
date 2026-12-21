import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../../src/frontend/app/routes";
import { ThemeProvider } from "../../src/frontend/theme/ThemeProvider";

/** Render the real route tree at a given URL, exactly as the browser would. */
export function renderApp(path = "/") {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
}
