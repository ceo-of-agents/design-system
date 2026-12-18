import { useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { FormField } from '../FormField/FormField';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { Skeleton } from '../Skeleton/Skeleton';
import { Slider } from '../Slider/Slider';
import { Tab, TabList, TabPanel, Tabs } from '../Tabs/Tabs';
import { TextInput } from '../TextInput/TextInput';
import { cx } from '../_internal/refs';
import { rovingTarget } from '../_internal/roving';
import { lookNames } from '../../looks';
import type { LookName } from '../../looks';

export type LookTabId = 'icon' | 'colour' | 'picture';
export type LookSubject = 'department' | 'person' | 'cos';

export interface LookValue {
  /** A named look (`color.look.<name>`). */
  look?: LookName;
  /** A custom colour code, used instead of a named look. */
  color?: string;
  icon?: IconName;
  /** A picture URL; it replaces the icon. */
  picture?: string;
}

export interface ChangeLookLabels {
  /** "Change look: {name}". */
  title: string;
  close: string;
  preview: string;
  /** "This is how your messages look." */
  sample: string;
  tabsLabel: string;
  tabs: Record<LookTabId, string>;
  searchIcons: string;
  suggested: string;
  allIcons: string;
  /** `No icon matches "{query}". Try another word.` */
  noIcon: string;
  loadingIcons: string;
  colour: string;
  /** Name of each look, shown on hover and focus. */
  lookNames: Record<LookName, string>;
  custom: string;
  colourCode: string;
  /** "Use a colour code like #60A5FA." */
  colourError: string;
  /** "Icon contrast 7.0:1". */
  contrast?: string;
  confusing?: string;
  /** The privacy text of the Picture tab. */
  privacy: string;
  dropHere: string;
  choosePicture: string;
  usePicture?: string;
  removePicture: string;
  resetDefault: string;
  /** "The picture is deleted too." */
  resetNote: string;
  cancel: string;
  save: string;
  saving: string;
  /** Title of the conflict banner ("This look was changed elsewhere"). */
  conflictTitle: string;
  /** The question under the title ("Keep yours or use the new one?"). */
  conflict: string;
  keepMine: string;
  useNew: string;
  /** Accessible name of the colour wheel ("Hue and saturation"). */
  hueSaturation?: string;
  /** Name of the lightness slider ("Lightness"). */
  lightness?: string;
  /** Name of the crop frame ("Crop the picture"). */
  cropFrame?: string;
  /** Description of the crop frame ("Drag to move. Arrow keys move, plus and minus zoom."). */
  cropHint?: string;
  /** Name of the zoom slider ("Zoom"). */
  zoom?: string;
  /** "Small picture: it may look blurry." */
  smallPicture?: string;
}

/** The static state of the Picture tab's crop frame. Pointer and key behaviour are not part of this component yet. */
export interface LookCrop {
  /** The picture URL shown in the frame. */
  src: string;
  /** 1 is the whole picture; the zoom slider runs from 1 to 3. */
  zoom: number;
  /** The zoom value as text ("1.5x"). */
  zoomText: string;
  onZoomChange?: (zoom: number) => void;
  /** A circle for a person or the chief of staff, a rounded square for a department. */
  circle?: boolean;
  /** The picture is small: the blur hint shows. */
  small?: boolean;
}

/** The static state of the custom colour block. */
export interface LookWheel {
  /** 0 to 360. */
  hue: number;
  /** 0 to 100. */
  saturation: number;
  /** 0 to 100, the lightness slider. */
  lightness: number;
  onLightnessChange?: (lightness: number) => void;
}

export interface ChangeLookModalProps {
  open: boolean;
  onClose: () => void;
  /** The name of the department, person or chief of staff being changed. */
  name: string;
  kind?: LookSubject;
  value: LookValue;
  onChange: (value: LookValue) => void;
  tab: LookTabId;
  onTabChange: (tab: LookTabId) => void;
  labels: ChangeLookLabels;
  icons: { suggested: IconName[]; all: IconName[] };
  iconQuery: string;
  onIconQueryChange: (query: string) => void;
  iconsLoading?: boolean;
  /** The custom colour field's text and whether it is a valid code. */
  hex: string;
  onHexChange: (hex: string) => void;
  hexInvalid?: boolean;
  /** Draws the colour wheel and the lightness slider above the colour code (static; no pointer behaviour). */
  wheel?: LookWheel;
  /** Draws the crop frame with its zoom slider on the Picture tab (static). */
  crop?: LookCrop;
  /** An error under the Picture tab ("This is not a picture file."). */
  pictureError?: string;
  hasPicture?: boolean;
  onChoosePicture?: () => void;
  onRemovePicture?: () => void;
  /** A saved picture exists but is off. */
  onUsePicture?: () => void;
  /** The look was changed elsewhere. */
  conflict?: boolean;
  onKeepMine?: () => void;
  onUseNew?: () => void;
  /** The save failed. Drawn as an alert above the footer. */
  saveError?: string;
  /** A change was made and the code is valid. */
  canSave?: boolean;
  saving?: boolean;
  onSave: () => void;
  onReset?: () => void;
  inline?: boolean;
}

function RadioCells<T extends string>({
  label,
  className,
  items,
  value,
  onSelect,
  renderItem,
}: {
  label: string;
  className: string;
  items: { id: T; name: string }[];
  value: T | undefined;
  onSelect: (id: T) => void;
  renderItem: (id: T, checked: boolean) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cells = Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
    const next = rovingTarget(cells, document.activeElement, event.key, ['ArrowLeft', 'ArrowUp'], ['ArrowRight', 'ArrowDown']);
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  };
  const tabbable = items.some((item) => item.id === value) ? value : items[0]?.id;
  return (
    <div ref={ref} role="radiogroup" aria-label={label} className={className} onKeyDown={onKeyDown}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="radio"
          aria-checked={item.id === value}
          aria-label={item.name}
          title={item.name}
          tabIndex={item.id === tabbable ? 0 : -1}
          className="ds-look__cell"
          data-look={item.id}
          onClick={() => onSelect(item.id)}
        >
          {renderItem(item.id, item.id === value)}
        </button>
      ))}
    </div>
  );
}

/**
 * The modal for the look of a department, person or chief of staff: a live preview at the real sizes and three tabs
 * (Icon, Colour, Picture). Save is explicit and is the one primary; nothing saves on a click.
 */
export function ChangeLookModal(props: ChangeLookModalProps) {
  const { open, onClose, name, kind = 'department', value, onChange, tab, onTabChange, labels, icons, iconQuery, onIconQueryChange } = props;
  const cropHintId = useId();
  const lightnessId = useId();
  const zoomId = useId();
  const hexErrorId = useId();
  const query = iconQuery.trim().toLowerCase();
  const match = (list: IconName[]) => list.filter((icon) => icon.includes(query));
  const suggested = match(icons.suggested);
  const all = match(icons.all);
  const preview = { kind, name, look: value.look, color: value.color, icon: value.icon, src: value.picture } as const;

  const iconGroup = (title: string, list: IconName[], scroll: boolean) =>
    list.length > 0 ? (
      <div className="ds-look__group">
        <h3 className="ds-look__subhead">{title}</h3>
        <RadioCells
          label={title}
          className={cx('ds-look__cells', scroll && 'is-scroll')}
          items={list.map((icon) => ({ id: icon, name: icon }))}
          value={value.icon}
          onSelect={(icon) => onChange({ ...value, icon })}
          renderItem={(icon) => <Icon name={icon} size={20} />}
        />
      </div>
    ) : null;

  const footer = (
    <>
      <div className="ds-look__reset">
        <Button variant="ghost" onClick={props.onReset}>
          {labels.resetDefault}
        </Button>
        {props.hasPicture ? <span className="ds-look__note">{labels.resetNote}</span> : null}
      </div>
      <Button variant="quiet" onClick={onClose}>
        {labels.cancel}
      </Button>
      <Button variant="primary" loading={props.saving} disabled={!props.canSave} onClick={props.onSave}>
        {props.saving ? labels.saving : labels.save}
      </Button>
    </>
  );

  return (
    <Dialog open={open} onClose={onClose} size="lg" title={labels.title} closeLabel={labels.close} actions={footer} actionsLayout="row" inline={props.inline} error={props.saveError} className="ds-look">
      {props.conflict ? (
        <Banner tone="warning" role="alert" heading={labels.conflictTitle} actionLabel={labels.keepMine} onAction={props.onKeepMine} secondaryLabel={labels.useNew} onSecondary={props.onUseNew}>
          {labels.conflict}
        </Banner>
      ) : null}
      <div className="ds-look__layout">
        <section aria-label={labels.preview} className="ds-look__preview">
          <Avatar {...preview} size={96} />
          <div className="ds-look__sizes">
            <Avatar {...preview} size={28} />
            <Avatar {...preview} size={24} />
            <Avatar {...preview} size={20} />
          </div>
          <div className="ds-look__sample">
            <Avatar {...preview} size={24} />
            <span>
              <strong>{name}</strong> {labels.sample}
            </span>
          </div>
        </section>
        <div className="ds-look__editor">
          <Tabs variant="underline" value={tab} onValueChange={(next) => onTabChange(next as LookTabId)}>
            <TabList aria-label={labels.tabsLabel}>
              {(['icon', 'colour', 'picture'] as const).map((id) => (
                <Tab key={id} value={id}>
                  {labels.tabs[id]}
                </Tab>
              ))}
            </TabList>
            <TabPanel value="icon" className="ds-look__panel">
              <TextInput variant="search" aria-label={labels.searchIcons} placeholder={labels.searchIcons} value={iconQuery} onChange={(event) => onIconQueryChange(event.target.value)} />
              {props.iconsLoading ? (
                <div className="ds-look__cells" aria-busy="true">
                  {Array.from({ length: 12 }, (_, n) => (
                    <Skeleton key={n} variant="block" className="ds-look__skeleton" />
                  ))}
                  <span className="ds-visually-hidden" role="status">
                    {labels.loadingIcons}
                  </span>
                </div>
              ) : suggested.length + all.length === 0 ? (
                <p className="ds-look__note">{labels.noIcon.replace('{query}', iconQuery)}</p>
              ) : (
                <>
                  {iconGroup(labels.suggested, suggested, false)}
                  {iconGroup(labels.allIcons, all, true)}
                </>
              )}
            </TabPanel>
            <TabPanel value="colour" className="ds-look__panel">
              <RadioCells
                label={labels.colour}
                className="ds-look__swatches"
                items={lookNames.map((id) => ({ id, name: labels.lookNames[id] }))}
                value={value.color ? undefined : value.look}
                onSelect={(look) => onChange({ look, icon: value.icon })}
                renderItem={(id, checked) => (
                  <span className="ds-look__swatch" style={{ background: `var(--color-look-${id}-bg)`, color: `var(--color-look-${id}-glyph)` }}>
                    {checked ? <Icon name="check" size={16} /> : null}
                  </span>
                )}
              />
              <h3 className="ds-look__subhead">{labels.custom}</h3>
              {props.wheel ? (
                <>
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label={labels.hueSaturation}
                    aria-valuemin={0}
                    aria-valuemax={360}
                    aria-valuenow={props.wheel.hue}
                    aria-valuetext={props.hex}
                    className="ds-look__wheel"
                    style={{ background: 'radial-gradient(circle closest-side, hsl(0 0% 50%), hsl(0 0% 50% / 0)), conic-gradient(hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(0 100% 50%))' }}
                  >
                    <span
                      className="ds-look__wheel-thumb"
                      style={{
                        left: `${50 + 0.5 * props.wheel.saturation * Math.cos(((props.wheel.hue - 90) * Math.PI) / 180)}%`,
                        top: `${50 + 0.5 * props.wheel.saturation * Math.sin(((props.wheel.hue - 90) * Math.PI) / 180)}%`,
                      }}
                    />
                  </div>
                  {labels.lightness ? (
                    <div className="ds-look__slider">
                      <label htmlFor={lightnessId} className="ds-look__slider-label">
                        {labels.lightness}
                      </label>
                      <Slider id={lightnessId} label={labels.lightness} value={props.wheel.lightness} valueText={props.hex} onChange={props.wheel.onLightnessChange} />
                    </div>
                  ) : null}
                </>
              ) : null}
              <FormField label={labels.colourCode}>
                {(control) => (
                  <>
                  <TextInput
                    {...control}
                    invalid={Boolean(props.hexInvalid)}
                    aria-invalid={props.hexInvalid ? true : undefined}
                    aria-describedby={props.hexInvalid ? hexErrorId : control['aria-describedby']}
                    variant="code"
                    className="ds-look__hex"
                    value={props.hex}
                    onChange={(event) => props.onHexChange(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                  />
                  {props.hexInvalid ? (
                    <p id={hexErrorId} role="alert" className="ds-field__error">
                      <Icon name="alert" size={16} className="ds-field__error-icon" />
                      <span>{labels.colourError}</span>
                    </p>
                  ) : null}
                  </>
                )}
              </FormField>
              {labels.contrast ? <p className="ds-look__note">{labels.contrast}</p> : null}
              {labels.confusing ? <p className="ds-look__note">{labels.confusing}</p> : null}
            </TabPanel>
            <TabPanel value="picture" className="ds-look__panel">
              <Banner tone="neutral" role="status">
                {labels.privacy}
              </Banner>
              {props.pictureError ? (
                <p role="alert" className="ds-look__error">
                  <Icon name="alert" size={12} /> {props.pictureError}
                </p>
              ) : null}
              {props.hasPicture ? null : <div className="ds-look__drop">{labels.dropHere}</div>}
              {props.crop ? (
                <>
                  <div role="group" aria-label={labels.cropFrame} aria-describedby={cropHintId} className={cx('ds-look__crop', props.crop.circle && 'is-circle')}>
                    <img src={props.crop.src} alt="" className="ds-look__crop-img" style={{ transform: `scale(${props.crop.zoom})` }} />
                  </div>
                  <span id={cropHintId} className="ds-visually-hidden">
                    {labels.cropHint}
                  </span>
                  {labels.zoom ? (
                    <div className="ds-look__slider">
                      <label htmlFor={zoomId} className="ds-look__slider-label">
                        {labels.zoom}
                      </label>
                      <div className="ds-look__slider-row">
                        <Slider id={zoomId} label={labels.zoom} value={props.crop.zoom} min={1} max={3} step={0.1} valueText={props.crop.zoomText} onChange={props.crop.onZoomChange} />
                        {props.crop.zoomText ? <span className="ds-look__slider-value">{props.crop.zoomText}</span> : null}
                      </div>
                    </div>
                  ) : null}
                  {props.crop.small && labels.smallPicture ? <p className="ds-look__note">{labels.smallPicture}</p> : null}
                </>
              ) : null}
              <div className="ds-look__buttons">
                <Button size="sm" variant="quiet" onClick={props.onChoosePicture}>
                  {labels.choosePicture}
                </Button>
                {props.onUsePicture && labels.usePicture ? (
                  <Button size="sm" variant="quiet" onClick={props.onUsePicture}>
                    {labels.usePicture}
                  </Button>
                ) : null}
                {props.hasPicture ? (
                  <Button size="sm" variant="ghost" onClick={props.onRemovePicture}>
                    {labels.removePicture}
                  </Button>
                ) : null}
              </div>
            </TabPanel>
          </Tabs>
        </div>
      </div>
    </Dialog>
  );
}
