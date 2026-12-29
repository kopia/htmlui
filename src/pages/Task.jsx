import { faStopCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import React, { Component, use } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import Table from "react-bootstrap/Table";
import Spinner from "react-bootstrap/Spinner";
import { Logs } from "../components/Logs";
import { useNavigate, useLocation, useParams } from "react-router";
import { formatDuration, sizeDisplayName } from "../utils/formatutils";
import { redirect } from "../utils/uiutil";
import { GoBackButton } from "../components/GoBackButton";
import { cancelTask } from "../utils/taskutil";
import { t } from "../i18n";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import { ErrorBox } from "../components/ErrorBox";
import PropTypes from "prop-types";

class TaskInternal extends Component {
  constructor() {
    super();
    this.state = {
      items: [],
      isLoading: true,
      error: null,
      showLog: false,
    };

    this.taskID = this.taskID.bind(this);
    this.fetchTask = this.fetchTask.bind(this);

    // poll frequently, we will stop as soon as the task ends.
    this.interval = window.setInterval(() => this.fetchTask(), 500);
  }

  componentDidMount() {
    this.fetchTask();
  }

  componentWillUnmount() {
    if (this.interval) {
      window.clearInterval(this.interval);
    }
  }

  taskID(props) {
    return props.taskID || props.params.tid;
  }

  fetchTask() {
    axios
      .get("/api/v1/tasks/" + this.taskID(this.props))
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
    if (this.taskID(prevProps) !== this.taskID(this.props)) {
      this.fetchTask();
    }
  }

  summaryControl(task) {
    const dur = formatDuration(task.startTime, task.endTime, true);

    switch (task.status) {
      case "SUCCESS":
        return (
          <Alert size="sm" variant="success">
            {t("Task succeeded after {duration}.", { duration: dur })}
          </Alert>
        );

      case "FAILED":
        return (
          <Alert variant="danger">
            <ErrorBox error={task.errorMessage} title="Error:" />
          </Alert>
        );

      case "CANCELED":
        return <Alert variant="warning">{t("Task canceled.")}</Alert>;

      case "CANCELING":
        return (
          <Alert variant="primary">
            <Spinner animation="border" variant="warning" size="sm" />{" "}
            {t("Canceling {duration}: {progress}.", {
              duration: dur,
              progress: task.progressInfo || t("finishing up"),
            })}
          </Alert>
        );

      default:
        return (
          <Alert variant="primary">
            <Spinner animation="border" variant="primary" size="sm" />{" "}
            {t("Running for {duration}: {progress}.", {
              duration: dur,
              progress: task.progressInfo || t("starting up"),
            })}
          </Alert>
        );
    }
  }

  valueThreshold() {
    if (this.props.showZeroCounters) {
      return -1;
    }

    return 0;
  }

  counterBadge(label, c) {
    const value = c?.value ?? 0;
    if (value <= this.valueThreshold()) {
      return "";
    }

    let formatted = value.toLocaleString();
    if (c?.units === "bytes") {
      formatted = sizeDisplayName(value);
    }

    return (
      <tr key={label}>
        <td>{t(label)}</td>
        <td>{formatted}</td>
      </tr>
    );
  }

  counterLevelToSortOrder(l) {
    switch (l) {
      case "error":
        return 30;
      case "notice":
        return 10;
      case "warning":
        return 5;
      default:
        return 0;
    }
  }

  sortedBadges(counters) {
    let keys = Object.keys(counters);

    // sort keys by their level and the name alphabetically.
    keys.sort((a, b) => {
      const levelA = counters[a]?.level ?? "";
      const levelB = counters[b]?.level ?? "";
      if (levelA !== levelB) {
        return this.counterLevelToSortOrder(levelB) - this.counterLevelToSortOrder(levelA);
      }

      if (a < b) {
        return -1;
      }

      if (a > b) {
        return 1;
      }

      return 0;
    });

    return keys.map((c) => this.counterBadge(c, counters[c]));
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
      <Form>
        {this.props.navigate && (
          <Row>
            <Form.Group>
              <h4>
                <GoBackButton />
                {task.status === "RUNNING" && (
                  <>
                    &nbsp;
                    <Button size="sm" variant="danger" onClick={() => cancelTask(task.id)}>
                      <FontAwesomeIcon icon={faStopCircle} /> {t("Stop")}{" "}
                    </Button>
                  </>
                )}
                &nbsp;{t(task.kind)}: {task.description}
              </h4>
            </Form.Group>
          </Row>
        )}
        <Row>
          <Col xs={12}>{this.summaryControl(task)}</Col>
        </Row>
        {task.counters && (
          <Row>
            <Col>
              <Table bordered hover size="sm">
                <thead>
                  <tr>
                    <th>{t("Counter")}</th>
                    <th>{t("Value")}</th>
                  </tr>
                </thead>
                <tbody>{this.sortedBadges(task.counters, bytesStringBase2)}</tbody>
              </Table>
            </Col>
          </Row>
        )}
        <Row>
          <Col xs={6}>
            <Form.Group>
              <Form.Label>{t("Started")}</Form.Label>
              <Form.Control type="text" readOnly={true} value={new Date(task.startTime).toLocaleString()} />
            </Form.Group>
          </Col>
          <Col xs={6}>
            <Form.Group>
              <Form.Label>{t("Finished")}</Form.Label>
              <Form.Control type="text" readOnly={true} value={new Date(task.endTime).toLocaleString()} />
            </Form.Group>
          </Col>
        </Row>
        <Row>
          <Form.Group>
            <Form.Label>Logs</Form.Label>
            <Logs taskID={this.taskID(this.props)} />
          </Form.Group>
        </Row>
      </Form>
    );
  }
}

TaskInternal.propTypes = {
  navigate: PropTypes.func,
  params: PropTypes.object,
  location: PropTypes.object,
  taskID: PropTypes.string,
  showZeroCounters: PropTypes.bool,
};

export function Task(props) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  use(UIPreferencesContext);

  return <TaskInternal navigate={navigate} location={location} params={params} {...props} />;
}
