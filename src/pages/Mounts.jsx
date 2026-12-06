import { faInfoCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import React, { Component } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Col from "react-bootstrap/Col";
import Row from "react-bootstrap/Row";
import { Link } from "react-router";
import KopiaTable from "../components/KopiaTable";
import { objectLink } from "../utils/formatutils";
import { redirect } from "../utils/uiutil";

const MAX_PREVIEW_ENTRIES = 5;

// Lists the first top-level entries of a mounted directory so users can recognize what they mounted.
export function contentsPreview(entries) {
  if (!entries) {
    return "";
  }

  if (entries.length === 0) {
    return "(empty)";
  }

  const names = entries.slice(0, MAX_PREVIEW_ENTRIES).map((e) => (e.type === "d" ? e.name + "/" : e.name));
  if (entries.length > MAX_PREVIEW_ENTRIES) {
    names.push(`... (+${entries.length - MAX_PREVIEW_ENTRIES} more)`);
  }

  return names.join(", ");
}

export class Mounts extends Component {
  constructor() {
    super();
    this.state = {
      items: [],
      contents: {},
      isLoading: true,
      error: null,
    };

    this.fetchMounts = this.fetchMounts.bind(this);
    this.fetchContents = this.fetchContents.bind(this);
    this.unmount = this.unmount.bind(this);
  }

  componentDidMount() {
    this.fetchMounts();
    this.interval = window.setInterval(this.fetchMounts, 5000);
  }

  componentWillUnmount() {
    window.clearInterval(this.interval);
  }

  fetchMounts() {
    axios
      .get("/api/v1/mounts")
      .then((result) => {
        const items = result.data.items || [];
        this.setState({
          items,
          isLoading: false,
          error: null,
        });

        for (const m of items) {
          if (this.state.contents[m.root] === undefined) {
            this.fetchContents(m.root);
          }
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

  fetchContents(root) {
    // mark as pending to avoid duplicate requests while polling
    this.setState((prev) => ({ contents: { ...prev.contents, [root]: null } }));

    axios
      .get("/api/v1/objects/" + root)
      .then((result) => {
        this.setState((prev) => ({ contents: { ...prev.contents, [root]: result.data.entries || [] } }));
      })
      .catch((_error) => {
        // show the object ID instead and don't retry on every poll
        this.setState((prev) => ({ contents: { ...prev.contents, [root]: false } }));
      });
  }

  unmount(root) {
    axios
      .delete("/api/v1/mounts/" + root)
      .then((_result) => {
        this.fetchMounts();
      })
      .catch((error) => {
        this.setState({ error });
      });
  }

  browse(path) {
    window.kopiaUI.browseDirectory(path);
  }

  render() {
    const { items, contents, isLoading, error } = this.state;
    if (error) {
      return <p>{error.message}</p>;
    }
    if (isLoading) {
      return <p>Loading ...</p>;
    }

    const columns = [
      {
        id: "path",
        header: "Mounted As",
        width: 200,
        cell: (x) => <code>{x.row.original.path}</code>,
      },
      {
        id: "contents",
        header: "Contents",
        width: "",
        cell: (x) => (
          <Link to={objectLink(x.row.original.root)} title={x.row.original.root}>
            {Array.isArray(contents[x.row.original.root])
              ? contentsPreview(contents[x.row.original.root])
              : x.row.original.root}
          </Link>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        width: 200,
        cell: (x) => (
          <>
            {window.kopiaUI && (
              <>
                <Button size="sm" variant="secondary" onClick={() => this.browse(x.row.original.path)}>
                  Browse
                </Button>
                &nbsp;
              </>
            )}
            <Button
              size="sm"
              variant="secondary"
              data-testid={"unmount-" + x.row.original.root}
              onClick={() => this.unmount(x.row.original.root)}
            >
              Unmount
            </Button>
          </>
        ),
      },
    ];

    return (
      <Row>
        <Col>
          {!items.length ? (
            <Alert variant="info">
              <FontAwesomeIcon size="sm" icon={faInfoCircle} /> No snapshots are currently mounted. Snapshots mounted
              using &quot;Mount as Local Filesystem&quot; will appear here.
            </Alert>
          ) : (
            <KopiaTable data={items} columns={columns} />
          )}
        </Col>
      </Row>
    );
  }
}
