import { Icon } from './Icon';

/**
 * A portfolio entry on the contract `project-card` (LUN-18.2, LUN-18.9): the picture above, the category, the name, the
 * description and the sign of the click below it on the block surface; nothing lies over the picture. The whole card is one
 * link (the name's), and the surface turns under the pointer or the focus. No script is needed (LUN-18.3).
 */
export function ProjectCard({
  image,
  imageAlt = '',
  title,
  category,
  description,
  href = '#',
  linkLabel = 'view project',
  ratio = '4-5',
}: {
  image?: string;
  imageAlt?: string;
  title: string;
  category: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  ratio?: '4-5' | '1-1' | '3-2' | '16-9';
}) {
  return (
    <article className="lun-project-card" data-ratio={ratio}>
      {image ? (
        <img className="lun-project-card-image" src={image} alt={imageAlt} loading="lazy" />
      ) : null}
      <div className="lun-project-card-body">
        <p className="lun-project-card-category">{category}</p>
        <h3 className="lun-project-card-title">
          <a href={href}>{title}</a>
        </h3>
        {description ? <p className="lun-project-card-description">{description}</p> : null}
        <span className="lun-project-card-action" aria-hidden="true">
          {linkLabel}
          <Icon name="arrow-right" />
        </span>
      </div>
    </article>
  );
}
