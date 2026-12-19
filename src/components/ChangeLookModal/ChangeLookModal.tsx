import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { FormField } from '../FormField/FormField';
import { Icon } from '../Icon/Icon';
import { icons as coreIcons } from '../Icon/icons';
import type { IconName } from '../Icon/icons';
import { Skeleton } from '../Skeleton/Skeleton';
import { Slider } from '../Slider/Slider';
import { ColourWheel } from './ColourWheel';
import { CropFrame } from './CropFrame';
import { IconGrid } from './IconGrid';
import { hexToHsl, hslToHex, normaliseHex } from './colour-math';
import type { Hsl } from './colour-math';
import { DEFAULT_MAX_ZOOM, MIN_ZOOM, zoomTo } from './crop-math';
import type { CropValue } from './crop-math';
import { Tab, TabList, TabPanel, Tabs } from '../Tabs/Tabs';
import { TextInput } from '../TextInput/TextInput';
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
  /** A name from the package's icon set, or from the list an app passes in `icons` (draw it with `renderIcon`). */
  icon?: string;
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
  /** The wheel's value in words, with `{hue}` (degrees), `{saturation}` (percent) and `{lightness}` (percent) and `{hex}` ("Hue {hue} degrees, saturation {saturation} percent, {hex}"). Default: the hex. */
  wheelValue?: string;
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

/** The Picture tab's crop frame: drag to move the picture, arrow keys move it, plus and minus zoom, and the Zoom slider. */
export interface LookCrop {
  /** The picture URL shown in the frame. */
  src: string;
  /** 1 is the whole picture (its short side); the zoom slider runs from 1 to `maxZoom`. */
  zoom: number;
  /** The window's centre across the picture, 0 to 1. Default 0.5. */
  x?: number;
  /** The window's centre down the picture, 0 to 1. Default 0.5. */
  y?: number;
  /** The zoom value as text ("1.5x"). Default: the zoom with one decimal and "x". */
  zoomText?: string;
  /** The largest zoom. Default 3. */
  maxZoom?: number;
  /** The picture's size in pixels. Default: read from the loaded picture. */
  imageWidth?: number;
  imageHeight?: number;
  /** Called with every change of the crop (drag, keys, wheel or the slider). Use `cropRect` to turn it into a square of the source picture. */
  onCropChange?: (crop: CropValue) => void;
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
  /** Called with the new colour when the wheel or the slider changes it. */
  onChange?: (hsl: Hsl) => void;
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
  /** Icon names to offer. Pass `lookIconNames` from `@ceo-of-agents/design-system/look-icons` for the full set. */
  icons: { suggested: string[]; all: string[] };
  /** Draws one icon in a cell. Default: the package's `Icon` (names of `iconNames` only). Pass `(name) => <LookIcon name={name} />` for the full set. */
  renderIcon?: (name: string, size: 12 | 16 | 20, className?: string) => ReactNode;
  /** Called with the name of the icon that was picked (as well as `onChange`). */
  onIconChange?: (name: string) => void;
  /** The icons that match the search text. Default: names that contain the text. */
  iconSearch?: (query: string, names: readonly string[]) => readonly string[];
  /** How many icons the "All icons" grid draws first (more come on scroll). Default 160. */
  iconChunk?: number;
  iconQuery: string;
  onIconQueryChange: (query: string) => void;
  iconsLoading?: boolean;
  /** The custom colour field's text and whether it is a valid code. */
  hex: string;
  onHexChange: (hex: string) => void;
  hexInvalid?: boolean;
  /** The colour wheel and the lightness slider above the colour code, controlled by these values. */
  wheel?: LookWheel;
  /**
   * Called with the custom colour (`#RRGGBB`) when the wheel or the lightness slider changes it. Without `wheel` the modal keeps
   * the wheel's state itself (starting from `hex`) and draws it whenever this is set; it then also calls `onHexChange` and `onChange`.
   */
  onColourChange?: (hex: string, hsl: Hsl) => void;
  /** The crop frame with its zoom slider on the Picture tab. */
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
  const defaultSearch = (text: string, names: readonly string[]) => names.filter((icon) => icon.includes(text));
  const match = (list: string[]) => [...(props.iconSearch ?? defaultSearch)(query, list)];
  const suggested = match(icons.suggested);
  const all = match(icons.all);
  const isCore = (icon: string): icon is IconName => Object.hasOwn(coreIcons, icon);
  const drawIcon = (icon: string, size: 12 | 16 | 20, className?: string): ReactNode =>
    props.renderIcon ? props.renderIcon(icon, size, className) : isCore(icon) ? <Icon name={icon} size={size} className={className} /> : null;
  const pickIcon = (icon: string) => {
    onChange({ ...value, icon });
    props.onIconChange?.(icon);
  };
  // The preview draws an icon that is not one of the package's own as a node; a picture replaces the icon, as in the Avatar.
  const iconProps = (size: 12 | 16 | 20, className?: string) =>
    value.icon === undefined || value.picture
      ? {}
      : isCore(value.icon) && !props.renderIcon
        ? { icon: value.icon }
        : { iconNode: drawIcon(value.icon, size, className) };
  const previewAt = (size: 20 | 24 | 28 | 96) => (
    <Avatar kind={kind} name={name} look={value.look} color={value.color} src={value.picture} size={size} {...iconProps(size === 96 ? 20 : size <= 24 ? 12 : 16, size === 96 ? 'ds-avatar__icon--96' : undefined)} />
  );

  // The custom colour. With a `wheel` prop its values rule; without one the modal keeps them (and follows `hex` when it changes).
  const [ownHsl, setOwnHsl] = useState<Hsl>(() => hexToHsl(normaliseHex(props.hex) ?? value.color ?? '#000000'));
  const [seenHex, setSeenHex] = useState(props.hex);
  if (props.hex !== seenHex) {
    setSeenHex(props.hex);
    const typed = normaliseHex(props.hex);
    if (typed && typed !== hslToHex(ownHsl)) setOwnHsl(hexToHsl(typed));
  }
  const showWheel = Boolean(props.wheel || props.onColourChange);
  const hsl: Hsl = props.wheel ? { hue: props.wheel.hue, saturation: props.wheel.saturation, lightness: props.wheel.lightness } : ownHsl;
  const wheelHex = hslToHex(hsl);
  const changeColour = (next: Hsl) => {
    const hex = hslToHex(next);
    if (props.wheel) {
      props.wheel.onChange?.(next);
      if (next.lightness !== hsl.lightness) props.wheel.onLightnessChange?.(next.lightness);
    } else {
      setOwnHsl(next);
      props.onHexChange(hex);
      onChange({ color: hex, icon: value.icon });
    }
    props.onColourChange?.(hex, next);
  };
  const wheelText = labels.wheelValue
    ? labels.wheelValue
        .replace('{hue}', String(Math.round(hsl.hue)))
        .replace('{saturation}', String(Math.round(hsl.saturation)))
        .replace('{lightness}', String(Math.round(hsl.lightness)))
        .replace('{hex}', wheelHex)
    : props.hex;

  // The crop. The frame follows `crop` when it changes; between changes the modal keeps the pointer and key moves itself.
  const cropIn = props.crop;
  const cropKey = cropIn ? `${cropIn.zoom}|${cropIn.x ?? 0.5}|${cropIn.y ?? 0.5}` : '';
  const [cropState, setCropState] = useState<CropValue>({ zoom: cropIn?.zoom ?? MIN_ZOOM, x: cropIn?.x ?? 0.5, y: cropIn?.y ?? 0.5 });
  const [seenCrop, setSeenCrop] = useState(cropKey);
  if (cropKey !== seenCrop) {
    setSeenCrop(cropKey);
    if (cropIn) setCropState({ zoom: cropIn.zoom, x: cropIn.x ?? 0.5, y: cropIn.y ?? 0.5 });
  }
  const changeCrop = (next: CropValue) => {
    setCropState(next);
    cropIn?.onCropChange?.(next);
    if (next.zoom !== cropState.zoom) cropIn?.onZoomChange?.(next.zoom);
  };
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const imageWidth = cropIn?.imageWidth ?? natural?.width ?? 1;
  const imageHeight = cropIn?.imageHeight ?? natural?.height ?? 1;
  const maxZoom = cropIn?.maxZoom ?? DEFAULT_MAX_ZOOM;
  const zoomText = cropIn ? (cropIn.zoomText ?? `${cropState.zoom.toFixed(1)}x`) : '';

  const iconGroup = (title: string, list: string[], scroll: boolean) =>
    list.length > 0 ? (
      <div className="ds-look__group">
        <h3 className="ds-look__subhead">{title}</h3>
        <IconGrid key={query} label={title} names={list} selected={value.icon} onSelect={pickIcon} renderIcon={(icon) => drawIcon(icon, 20)} scroll={scroll} chunk={props.iconChunk} />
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
          {previewAt(96)}
          <div className="ds-look__sizes">
            {previewAt(28)}
            {previewAt(24)}
            {previewAt(20)}
          </div>
          <div className="ds-look__sample">
            {previewAt(24)}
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
              {showWheel ? (
                <>
                  <ColourWheel hsl={hsl} label={labels.hueSaturation} valueText={wheelText} onChange={changeColour} />
                  {labels.lightness ? (
                    <div className="ds-look__slider">
                      <label htmlFor={lightnessId} className="ds-look__slider-label">
                        {labels.lightness}
                      </label>
                      <Slider id={lightnessId} label={labels.lightness} value={Math.round(hsl.lightness)} valueText={props.wheel ? props.hex : wheelHex} onChange={(lightness) => changeColour({ ...hsl, lightness })} />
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
                  <CropFrame
                    src={props.crop.src}
                    crop={cropState}
                    maxZoom={maxZoom}
                    imageWidth={imageWidth}
                    imageHeight={imageHeight}
                    onImageLoad={(width, height) => setNatural({ width, height })}
                    circle={props.crop.circle}
                    label={labels.cropFrame}
                    describedBy={cropHintId}
                    onChange={changeCrop}
                  />
                  <span id={cropHintId} className="ds-visually-hidden">
                    {labels.cropHint}
                  </span>
                  {labels.zoom ? (
                    <div className="ds-look__slider">
                      <label htmlFor={zoomId} className="ds-look__slider-label">
                        {labels.zoom}
                      </label>
                      <div className="ds-look__slider-row">
                        <Slider id={zoomId} label={labels.zoom} value={cropState.zoom} min={MIN_ZOOM} max={maxZoom} step={0.01} valueText={zoomText} onChange={(zoom) => changeCrop(zoomTo(imageWidth, imageHeight, cropState, zoom, maxZoom))} />
                        {zoomText ? <span className="ds-look__slider-value">{zoomText}</span> : null}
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
