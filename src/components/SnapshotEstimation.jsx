import { faChevronCircleDown, faChevronCircleUp, faStopCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import React, { Component, use } from "react";
import Button from "react-bootstrap/Button";
import Spinner from "react-bootstrap/esm/Spinner";
import Form from "react-bootstrap/Form";
import { Logs } from "./Logs";
import { sizeDisplayName } from "../utils/formatutils";
import { redirect } from "../utils/uiutil";
import { cancelTask } from "../utils/taskutil";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import { t } from "../i18n";
import { ErrorBox } from "./ErrorBox";
import { useNavigate, useLocation, useParams } from "react-router";

export class SnapshotEstimationInternal extends Component {
  constructor() {
    super();
    this.state = {
      isLoading: true,
      error: null,
      showLog: false,
    };

    this.taskID = this.taskID.bind(this);
    this.fetchTask = this.fetchTask.bind(this);

    // poll frequently, we will stop as soon as the task ends.
    this.interval = window.setInterval(() => this.fetchTask(this.props), 500);
  }

  componentDidMount() {
    this.fetchTask(this.props);
  }

  componentWillUnmount() {
    if (this.interval) {
      window.clearInterval(this.interval);
    }
  }

  taskID(props) {
    return props.taskID || props.params.tid;
  }

  fetchTask(props) {
    axios
      .get("/api/v1/tasks/" + this.taskID(props))
      .then((result) => {
        this.setState({
          task: result.data,
          isLoading: false,
        });

        if (result.data.endTime) {
          window.clearInterval(this.interval);
          this.interval = null;
        }
      })
      .catch((error) => {
        redirect(error);
        this.setState({
          error,
          isLoading: false,
        });
      });
  }

  componentDidUpdate(prevProps) {
    if (prevProps !== this.props) {
      this.fetchTask(this.props);
    }
  }

  taskStatusDescription(task) {
    if (task.status === "RUNNING") {
      return (
        <>
          <Spinner animation="border" variant="primary" size="sm" />
        </>
      );
    }

    if (task.status === "SUCCESS") {
      return t("Total");
    }

    if (task.status === "CANCELED") {
      return t("(Canceled)");
    }

    return t(task.status);
  }

  render() {
    const { task, isLoading, error } = this.state;
    const { bytesStringBase2 } = this.context;
    if (error) {
      return <ErrorBox error={error} />;
    }

    if (isLoading) {
      return <p>{t("Loading ...")}</p>;
    }

    return (
      <>
        {task.counters && (
          <Form.Text className="estimateResults">
            {this.taskStatusDescription(task)} {t("Bytes:")}{" "}
            <b>{sizeDisplayName(task.counters["Bytes"]?.value, bytesStringBase2)}</b> (
            <b>{sizeDisplayName(task.counters["Excluded Bytes"]?.value, bytesStringBase2)}</b> {t("excluded")}){" "}
            {t("Files:")} <b>{task.counters["Files"]?.value}</b> (<b>{task.counters["Excluded Files"]?.value}</b>{" "}
            {t("excluded")}) {t("Directories:")} <b>{task.counters["Directories"]?.value}</b> (
            <b>{task.counters["Excluded Directories"]?.value}</b> {t("excluded")}) {t("Errors:")}{" "}
            <b>{task.counters["Errors"]?.value}</b> (<b>{task.counters["Ignored Errors"]?.value}</b> {t("ignored")})
          </Form.Text>
        )}
        {task.status === "RUNNING" && (
          <>
            &nbsp;
            <Button size="sm" variant="light" onClick={() => cancelTask(task.id)}>
              <FontAwesomeIcon icon={faStopCircle} color="red" /> {t("Cancel")}{" "}
            </Button>
          </>
        )}
        {this.state.showLog ? (
          <>
            <Button size="sm" variant="light" onClick={() => this.setState({ showLog: false })}>
              <FontAwesomeIcon icon={faChevronCircleUp} /> {t("Hide Log")}
            </Button>
            <Logs taskID={this.taskID(this.props)} />
          </>
        ) : (
          <Button size="sm" variant="light" onClick={() => this.setState({ showLog: true })}>
            <FontAwesomeIcon icon={faChevronCircleDown} /> {t("Show Log")}
          </Button>
        )}
      </>
    );
  }
}

export function SnapshotEstimation(props) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  use(UIPreferencesContext);

  return <SnapshotEstimationInternal navigate={navigate} location={location} params={params} {...props} />;
}
