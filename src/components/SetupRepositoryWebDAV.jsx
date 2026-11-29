import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";

export class SetupRepositoryWebDAV extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["url"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("WebDAV Server URL"), "url", {
            autoFocus: true,
            placeholder: "http[s]://server:port/path",
          })}
        </Row>
        <Row>
          {OptionalField(this, t("Username"), "username", {
            placeholder: t("enter username"),
          })}
          {OptionalField(this, t("Password"), "password", {
            placeholder: t("enter password"),
            type: "password",
          })}
        </Row>
      </>
    );
  }
}

SetupRepositoryWebDAV.propTypes = {
  initial: PropTypes.object,
};
