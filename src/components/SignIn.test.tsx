import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { createAccount, refreshVisitor, sendPasswordReset, signInWithEmail } from "../admins.ts";
import { CheckEmail } from "./CheckEmail.tsx";
import { SignIn } from "./SignIn.tsx";

vi.mock("../admins.ts", () => ({
  createAccount: vi.fn(), refreshVisitor: vi.fn(), sendPasswordReset: vi.fn(), sendVerification: vi.fn(),
  signIn: vi.fn(), signInWithEmail: vi.fn(), signOut: vi.fn(),
}));

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
async function fill(email: string, password: string) {
  await userEvent.type(screen.getByLabelText("Email"), email);
  await userEvent.type(screen.getByLabelText("Password"), password);
}

beforeEach(() => {
  vi.resetAllMocks();
});

it("signs in with an email and password", async () => {
  render(<SignIn />);
  await fill("lead@example.com", "long enough");
  await press("Sign in");
  expect(signInWithEmail).toHaveBeenCalledWith("lead@example.com", "long enough");
  expect(createAccount).not.toHaveBeenCalled();
});

it.each(["auth/invalid-credential", "auth/wrong-password"])("explains a wrong password (%s)", async (code) => {
  vi.mocked(signInWithEmail).mockRejectedValue({ code });
  render(<SignIn />);
  await fill("lead@example.com", "wrong one");
  await press("Sign in");
  expect(screen.getByRole("alert")).toHaveTextContent("Wrong email or password.");
});

it("won't create an account with a short password", async () => {
  render(<SignIn />);
  await press("I'm new");
  await fill("lead@example.com", "short");
  await press("Create account");
  expect(screen.getByRole("alert")).toHaveTextContent("Use at least 8 characters.");
  expect(createAccount).not.toHaveBeenCalled();
});

it("sends a reset link without saying whether the account exists", async () => {
  vi.mocked(sendPasswordReset).mockResolvedValue(undefined);
  render(<SignIn />);
  await userEvent.type(screen.getByLabelText("Email"), "lead@example.com");
  await press("Forgot password?");
  expect(screen.getByRole("status")).toHaveTextContent("If that email has an account");
});

it("keeps waiting until the link in the email is opened", async () => {
  vi.mocked(refreshVisitor).mockResolvedValue(false);
  render(<CheckEmail email="lead@example.com" />);
  await press("I opened the link");
  expect(screen.getByRole("status")).toHaveTextContent("Not yet.");
});
