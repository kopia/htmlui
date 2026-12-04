import { render, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";
import { stateProperty, isInvalidNumber, validateRequiredFields, handleChange } from "../../src/forms";
import { RequiredField } from "../../src/forms/RequiredField";
import { RequiredNumberField } from "../../src/forms/RequiredNumberField";

// Regression test: a required field that the user never touched must not be
// rendered as invalid. Validation errors may only appear after the form has
// been submitted (validateRequiredFields sets the field to "") or after the
// user cleared it.
class TestForm extends React.Component {
  constructor(props) {
    super(props);
    this.state = {};
    this.handleChange = handleChange.bind(this);
  }

  render() {
    return (
      <form>
        {RequiredField(this, "Repository name", "name")}
        {RequiredNumberField(this, "Port", "port")}
      </form>
    );
  }
}

describe("required field false positive regression", () => {
  it("stateProperty passes the caller default through for missing fields", () => {
    const component = { state: {} };

    expect(stateProperty(component, "missing", null)).toBeNull();
    expect(stateProperty(component, "missing", "x")).toBe("x");
    expect(stateProperty(component, "missing")).toBe("");
  });

  it("isInvalidNumber treats null as an empty value", () => {
    expect(isInvalidNumber(null)).toBe(false);
    expect(isInvalidNumber(undefined)).toBe(false);
    expect(isInvalidNumber("")).toBe(false);
    expect(isInvalidNumber("abc")).toBe(true);
  });

  it("does not mark untouched required fields as invalid on first render", () => {
    render(<TestForm />);

    expect(screen.getByTestId("control-name")).not.toHaveClass("is-invalid");
    expect(screen.getByTestId("control-port")).not.toHaveClass("is-invalid");
  });

  it("marks required fields as invalid only after validation runs", () => {
    const ref = React.createRef();
    render(<TestForm ref={ref} />);

    expect(screen.getByTestId("control-name")).not.toHaveClass("is-invalid");

    act(() => {
      expect(validateRequiredFields(ref.current, ["name"])).toBe(false);
    });

    expect(screen.getByTestId("control-name")).toHaveClass("is-invalid");
    // Numeric fields stay untouched by the required-field check.
    expect(screen.getByTestId("control-port")).not.toHaveClass("is-invalid");
  });

  it("clears the error once the user types a value", () => {
    const ref = React.createRef();
    render(<TestForm ref={ref} />);

    act(() => {
      validateRequiredFields(ref.current, ["name"]);
    });
    expect(screen.getByTestId("control-name")).toHaveClass("is-invalid");

    act(() => {
      ref.current.handleChange({ target: { name: "name", value: "repo" } });
    });

    expect(screen.getByTestId("control-name")).not.toHaveClass("is-invalid");
    expect(screen.getByTestId("control-name")).toHaveValue("repo");
  });
});
