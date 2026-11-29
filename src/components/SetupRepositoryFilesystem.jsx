import React, { Component } from "react";
import { handleChange, validateRequiredFields } from "../forms";
import { RequiredDirectory } from "../forms/RequiredDirectory";
import PropTypes from "prop-types";
import { t } from "../i18n";

export class SetupRepositoryFilesystem extends Component {
  constructor(props) {
    super();

    this.state = {
      ...props.initial,
    };
    this.handleChange = handleChange.bind(this);
  }

  validate() {
    return validateRequiredFields(this, ["path"]);
  }

  render() {
    return (
      <>
        {RequiredDirectory(this, t("Directory Path"), "path", {
          autoFocus: true,
          placeholder: t("enter directory path where you want to store repository files"),
        })}
      </>
    );
  }
}

SetupRepositoryFilesystem.propTypes = {
  initial: PropTypes.object,
};
