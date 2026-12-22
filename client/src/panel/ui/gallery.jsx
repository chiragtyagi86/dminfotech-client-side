import { Link } from "react-router-dom";
import { mediaUrl } from "../format";
import { StatusPill } from "./data";

/** Image-led card. `to` makes the whole card open the editor. */
export function GalleryCard({ image, letter, title, to, meta, status, featured, portrait, actions, children }) {
  return (
    <article className={`dm-gcard ${featured ? "is-featured" : ""} ${portrait ? "is-portrait" : ""}`}>
      <div className="dm-gcard-media">
        {image ? <img src={mediaUrl(image)} alt="" loading="lazy" /> : <span className="is-letter" aria-hidden="true">{letter || title?.charAt(0)}</span>}
        {status && <StatusPill status={status} />}
      </div>
      <div className="dm-gcard-body">
        <h3>{to ? <Link to={to}>{title}</Link> : title}</h3>
        {meta && <p>{meta}</p>}
        {children}
      </div>
      <div className="dm-gcard-foot">{actions}</div>
    </article>
  );
}
