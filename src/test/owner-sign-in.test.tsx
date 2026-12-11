import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OwnerSignIn } from "@/components/owner-sign-in";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
  signUp: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

describe("Existing owner sign-in", () => {
  it("uses the existing credentials without attempting to create an account", async () => {
    render(<OwnerSignIn />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "owner@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "existing-owner-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "owner@example.com", password: "existing-owner-password",
    }));
    expect(auth.signUp).not.toHaveBeenCalled();
  });
});