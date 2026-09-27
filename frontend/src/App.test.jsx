import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";
import { api } from "./api.js";

vi.mock("./api.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, api: { ...actual.api, post: vi.fn() } };
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("sign-in screen", () => {
  it("submits credentials and displays the API authentication error", async () => {
    api.post.mockRejectedValue({
      response: { data: { error: "Email or password is incorrect" } },
    });
    render(
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>,
    );
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "reporter@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "incorrect-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Email or password is incorrect",
      ),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      email: "reporter@example.test",
      password: "incorrect-password",
    });
  });
});
