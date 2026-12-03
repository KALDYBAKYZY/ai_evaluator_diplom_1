import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "../api/client";
import { Pagination } from "../components/ui/Pagination";
import { ScoreBar } from "../components/ui/ScoreBar";
import { EmptyState, ErrorState } from "../components/ui/States";
import { TextField } from "../components/ui/Field";

describe("UI components", () => {
  it("Pagination calls onChange and disables buttons at edges", async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pages={3} total={25} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Назад" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Вперёд" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("ErrorState shows API message and retry", async () => {
    const onRetry = vi.fn();
    render(<ErrorState error={new ApiError(500, "x", "Сервер упал")} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Сервер упал");
    await userEvent.click(screen.getByRole("button", { name: "Повторить" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("EmptyState renders title", () => {
    render(<EmptyState title="Пусто" text="Нет данных" />);
    expect(screen.getByText("Пусто")).toBeInTheDocument();
  });

  it("TextField links label and error", () => {
    render(<TextField label="Email" error="Неверный email" />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Неверный email");
  });

  it("ScoreBar exposes value", () => {
    render(<ScoreBar score={4} label="Рынок" />);
    expect(screen.getByRole("meter", { name: "Рынок" })).toHaveAttribute("aria-valuenow", "4");
  });
});
