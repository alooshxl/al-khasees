import { render, screen } from "@testing-library/react";
import "./i18n";
import App from "./App";

describe("App", () => {
  it("renders the app title", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "الخسيس" })).toBeInTheDocument();
  });
});
