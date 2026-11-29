import React, { Component } from "react";
import Row from "react-bootstrap/Row";
import { handleChange, validateRequiredFields } from "../forms";
import { OptionalField } from "../forms/OptionalField";
import { RequiredField } from "../forms/RequiredField";
import PropTypes from "prop-types";
import { t } from "../i18n";

export class SetupRepositoryRclone extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["remotePath"]);
  }

  render() {
    return (
      <>
        <Row>
          {RequiredField(this, t("Rclone Remote Path"), "remotePath", {
            autoFocus: true,
            placeholder: t("enter <name-of-rclone-remote>:<path>"),
          })}
        </Row>
        <Row>
          {OptionalField(this, t("Rclone Executable Path"), "rcloneExe", {
            placeholder: t("enter path to rclone executable"),
          })}
        </Row>
      </>
    );
  }
}

SetupRepositoryRclone.propTypes = {
  initial: PropTypes.object,
};
