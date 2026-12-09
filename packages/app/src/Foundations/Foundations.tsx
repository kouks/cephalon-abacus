import * as styles from './Foundations.css';
import { type FoundationsSection, useFoundations } from './Foundations.hooks';

export type FoundationsProps = { readonly section: FoundationsSection };

type View = ReturnType<typeof useFoundations>;

const Colours = ({ groups }: Pick<View, 'groups'>) =>
  groups.map((group) => (
    <section key={group.name} className={styles.root}>
      <h2 className={styles.heading}>{group.name}</h2>
      <div className={styles.grid}>
        {group.swatches.map((swatch) => (
          <div key={swatch.name} className={styles.swatch}>
            <div className={styles.chip} style={{ background: swatch.color }} />
            <span className={styles.name}>{swatch.name}</span>
            <span>{swatch.value}</span>
          </div>
        ))}
      </div>
    </section>
  ));

const Rarities = ({ rarities }: Pick<View, 'rarities'>) => (
  <div className={styles.grid}>
    {rarities.map((r) => (
      <div
        key={r.name}
        className={styles.card}
        style={{ background: r.background, borderColor: r.edge, color: r.ink }}
      >
        <span className={styles.cardName}>{r.name}</span>
        <span style={{ color: r.sub }}>+150% Critical Chance</span>
      </div>
    ))}
  </div>
);

const Sizes = ({ sizes }: Pick<View, 'sizes'>) =>
  sizes.map((size) => (
    <div key={size.name} className={styles.row}>
      <span className={styles.swatch}>
        {size.name} · {size.value}
      </span>
      <span style={{ fontSize: size.size }}>Burst DPS 68,175</span>
    </div>
  ));

const Spaces = ({ spaces }: Pick<View, 'spaces'>) =>
  spaces.map((space) => (
    <div key={space.name} className={styles.row}>
      <span className={styles.swatch}>
        {space.name} · {space.value}
      </span>
      <span className={styles.bar} style={{ width: space.size }} />
    </div>
  ));

/** The theme's tokens, one section at a time, for Storybook. */
export const Foundations = ({ section }: FoundationsProps) => {
  const view = useFoundations(section);
  return (
    <div className={styles.root}>
      {view.isColour && <Colours groups={view.groups} />}
      {view.isRarity && <Rarities rarities={view.rarities} />}
      {view.isType && <Sizes sizes={view.sizes} />}
      {view.isSpace && <Spaces spaces={view.spaces} />}
    </div>
  );
};
