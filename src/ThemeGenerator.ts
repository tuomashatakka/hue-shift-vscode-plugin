/* eslint-disable max-lines */
/* eslint-disable complexity */
import { HueShiftSettings, BasePalette, SemanticColors, ColorPalette, ThemeDefinition, WorkbenchColors, TokenColors, TokenColorRule, DEFAULT_SETTINGS, SETTING_RANGES } from './types'
import { clamp, hslToHex, hexToHsl, mixColors, lighten, darken, addHex } from './ColorEngine'


export { DEFAULT_SETTINGS, SETTING_RANGES }

/**
 * Validates and clamps settings to their defined ranges.
 */
export function validateSettings (settings: Partial<HueShiftSettings>): HueShiftSettings {
  const result: HueShiftSettings = { ...DEFAULT_SETTINGS }

  // Clamp each numeric setting to its valid range
  const ranges = SETTING_RANGES

  if (typeof settings.hue === 'number')
    result.hue = clamp(settings.hue, ranges.hue[0], ranges.hue[1])
  if (typeof settings.saturation === 'number')
    result.saturation = clamp(settings.saturation, ranges.saturation[0], ranges.saturation[1])
  if (typeof settings.luminance === 'number')
    result.luminance = clamp(settings.luminance, ranges.luminance[0], ranges.luminance[1])
  if (typeof settings.aberration === 'number')
    result.aberration = clamp(settings.aberration, ranges.aberration[0], ranges.aberration[1])
  if (typeof settings.drift === 'number')
    result.drift = clamp(settings.drift, ranges.drift[0], ranges.drift[1])
  if (typeof settings.backgroundLevel === 'number')
    result.backgroundLevel = clamp(settings.backgroundLevel, ranges.backgroundLevel[0], ranges.backgroundLevel[1])
  if (typeof settings.dimMinor === 'number')
    result.dimMinor = clamp(settings.dimMinor, ranges.dimMinor[0], ranges.dimMinor[1])
  if (typeof settings.tintStrength === 'number')
    result.tintStrength = clamp(settings.tintStrength, ranges.tintStrength[0], ranges.tintStrength[1])
  if (typeof settings.brightness === 'number')
    result.brightness = clamp(settings.brightness, ranges.brightness[0], ranges.brightness[1])
  if (typeof settings.contrast === 'number')
    result.contrast = clamp(settings.contrast, ranges.contrast[0], ranges.contrast[1])

  // Handle tint - must be a valid hex color
  if (typeof settings.tint === 'string' && (/^#[0-9A-Fa-f]{6}$/).test(settings.tint))
    result.tint = settings.tint.toLowerCase()
  else if (typeof settings.tint === 'string' && (/^#[0-9A-Fa-f]{3}$/).test(settings.tint)) {
    // Expand shorthand hex
    const r = settings.tint[1]
    const g = settings.tint[2]
    const b = settings.tint[3]
    result.tint = `#${r}${r}${g}${g}${b}${b}`.toLowerCase()
  }

  return result
}

/**
 * Calculate the base color palette from HSL settings.
 * This generates the foundation colors before semantic mapping.
 */
export function calculateBasePalette (settings: HueShiftSettings): BasePalette {
  const {
    hue,
    saturation,
    luminance,
    aberration,
    backgroundLevel,
    tint,
    tintStrength,
  } = settings

  const sat = saturation / 100
  const lum = luminance / 100
  const ts = tintStrength

  // Generate raw HSL colors
  const rawPrimary = hslToHex(hue, sat, lum)
  const rawSecondary = hslToHex(hue + aberration, sat, lum)
  const rawTertiary = hslToHex(hue - aberration, sat, lum)

  // Apply tint mixing
  const primary = mixColors(tint, rawPrimary, ts)
  const secondary = mixColors(tint, rawSecondary, ts)
  const tertiary = mixColors(tint, rawTertiary, ts)

  // Calculate foundation colors for background
  const foundationS = clamp((sat - 0.40) / 10, 0, 1)
  const foundationL = lum / 10
  const foundation = hslToHex(hue, foundationS, foundationL)

  const subtracted = darken(foundation, 2.4)
  const bgLifted = lighten(subtracted, backgroundLevel / 5)
  const [ bgH, bgS, bgL ] = hexToHsl(bgLifted)
  const bgColor = hslToHex(bgH, clamp(bgS + backgroundLevel / 2000, 0, 1), bgL)

  const [ bgH2, bgS2, bgL2 ] = hexToHsl(bgColor)
  const [ tintH, tintS ] = hexToHsl(tint)
  const tintHueInfluence = tintH * ts / 100
  const tintSatInfluence = tintS * ts / 100
  const background = hslToHex(
    (bgH2 + tintHueInfluence) / 2,
    (bgS2 + tintSatInfluence) / 2,
    bgL2 * 0.75,
  )

  // Generate grayscale from background
  const veryLightGray = mixColors(tint, lighten(background, 60), ts)
  const lightGray = mixColors(tint, lighten(background, 40), ts)
  const gray = mixColors(tint, lighten(background, 20), ts)
  const darkGray = mixColors(tint, background, ts)
  const veryDarkGray = mixColors(tint, darken(background, 15), ts)

  return {
    primary,
    secondary,
    tertiary,
    background,
    veryLightGray,
    lightGray,
    gray,
    darkGray,
    veryDarkGray,
    rawPrimary,
    rawSecondary,
    rawTertiary,
  }
}

/**
 * Calculate semantic colors from the base palette.
 * Maps semantic meanings (keyword, string, etc.) to actual colors.
 */
export function calculateSemanticColors (
  base: BasePalette,
  settings: HueShiftSettings,
): SemanticColors {
  const { dimMinor, tint, tintStrength } = settings
  const ts = tintStrength

  const lightenedPrimary = addHex(base.rawPrimary, '#777777')
  const blendBasis = mixColors(base.background, lightenedPrimary, dimMinor)

  const keyword = base.primary
  const storage = base.primary
  const string = mixColors(blendBasis, base.rawPrimary, 60)
  const variable = mixColors(blendBasis, base.rawTertiary, 40)
  const func = base.tertiary
  const comment = mixColors(base.background, base.gray, dimMinor)
  const parameter = base.secondary
  const number = base.tertiary
  const operator = mixColors(blendBasis, base.rawPrimary, 25)

  // Additional semantic colors
  const type = base.secondary
  const classColor = mixColors(blendBasis, base.rawSecondary, 50)
  const interfaceColor = mixColors(blendBasis, base.rawTertiary, 60)
  const method = mixColors(blendBasis, base.rawSecondary, 40)
  const property = mixColors(blendBasis, base.rawPrimary, 35)
  const punctuation = base.gray
  const constant = mixColors(blendBasis, base.rawPrimary, 70)
  const tag = base.secondary
  const attribute = mixColors(blendBasis, base.rawSecondary, 30)

  return {
    keyword,
    storage,
    string,
    variable,
    function:  func,
    comment,
    parameter,
    operator,
    number,
    type,
    class:     classColor,
    interface: interfaceColor,
    method,
    property,
    punctuation,
    constant,
    tag,
    attribute,
  }
}

/**
 * Smart color assignment based on token category.
 * This function determines the appropriate color for a token based on its name pattern.
 */
// eslint-disable-next-line max-statements
function getColorForToken (token: string, base: BasePalette): string {
  const tokenLower = token.toLowerCase()

  // CATEGORY 1: Background Colors
  if (tokenLower.includes('background')) {
    // Editor and main backgrounds
    if (tokenLower.includes('editor.background') || token === 'editor.background')
      return base.background
    if (tokenLower.includes('editorpane.background') || token === 'editorPane.background')
      return base.background
    if (tokenLower.includes('peekvieweditor.background') || token === 'peekViewEditor.background')
      return base.background
    if (tokenLower.includes('peekviewresult.background') || token === 'peekViewResult.background')
      return base.background
    if (tokenLower.includes('editorwidget.background') || token === 'editorWidget.background')
      return base.background
    if (tokenLower.includes('editorhoverwidget.background') || token === 'editorHoverWidget.background')
      return base.background
    if (tokenLower.includes('editorghosttext.background') || token === 'editorGhostText.background')
      return base.background + '33'
    if (tokenLower.includes('inlinechat.background') || token === 'inlineChat.background')
      return base.background
    if (tokenLower.includes('inlinechatinput.background') || token === 'inlineChatInput.background')
      return base.darkGray
    if (tokenLower.includes('panel.background') || token === 'panel.background')
      return base.background
    if (tokenLower.includes('sidebar.background') || token === 'sideBar.background')
      return base.background
    if (tokenLower.includes('activitybar.background') || token === 'activityBar.background')
      return base.background
    if (tokenLower.includes('statusbar.background') || token === 'statusBar.background')
      return base.background
    if (tokenLower.includes('tab.unfocused') || tokenLower.includes('inactive'))
      return base.darkGray
    if (tokenLower.includes('dropdown.background') || token === 'dropdown.background')
      return base.darkGray
    if (tokenLower.includes('input.background') || token === 'input.background')
      return base.darkGray
    if (tokenLower.includes('button.secondarybackground') || token === 'button.secondaryBackground')
      return base.darkGray
    if (tokenLower.includes('list.active'))
      return base.primary + '33'
    if (tokenLower.includes('list.hover'))
      return base.gray + '33'
    if (tokenLower.includes('list.inactive'))
      return base.gray + '22'
    if (tokenLower.includes('list.focus'))
      return base.darkGray
    if (tokenLower.includes('badge.background') || token === 'badge.background')
      return base.primary
    if (tokenLower.includes('scrollbar'))
      return base.darkGray + '80'
    if (tokenLower.includes('minimap.background') || token === 'minimap.background')
      return base.background
    if (tokenLower.includes('minimapslider'))
      return base.gray + '80'
    // Generic background fallback
    return base.darkGray
  }


  // CATEGORY 2: Foreground Colors

  if (tokenLower.includes('foreground')) {
    // Primary text colors
    if (tokenLower.includes('editor.foreground') || token === 'editor.foreground')
      return base.veryLightGray
    if (tokenLower.includes('editorcursor.foreground') || token === 'editorCursor.foreground')
      return base.primary
    if (tokenLower.includes('activitybar.foreground') || token === 'activityBar.foreground')
      return base.veryLightGray
    if (tokenLower.includes('sidebar.foreground') || token === 'sideBar.foreground')
      return base.veryLightGray
    if (tokenLower.includes('statusbar.foreground') || token === 'statusBar.foreground')
      return base.veryLightGray
    if (tokenLower.includes('tab.activeforeground') || token === 'tab.activeForeground')
      return base.veryLightGray
    if (tokenLower.includes('tab.inactiveforeground') || token === 'tab.inactiveForeground')
      return base.gray
    if (tokenLower.includes('button.foreground') || token === 'button.foreground')
      return base.background
    if (tokenLower.includes('button.secondaryforeground') || token === 'button.secondaryForeground')
      return base.veryLightGray
    if (tokenLower.includes('dropdown.foreground') || token === 'dropdown.foreground')
      return base.veryLightGray
    if (tokenLower.includes('input.foreground') || token === 'input.foreground')
      return base.veryLightGray
    if (tokenLower.includes('input.placeholder'))
      return base.gray
    if (tokenLower.includes('badge.foreground') || token === 'badge.foreground')
      return base.background
    if (tokenLower.includes('list.hoverforeground') || token === 'list.hoverForeground')
      return base.veryLightGray
    if (tokenLower.includes('list.activeforeground') || token === 'list.activeSelectionForeground')
      return base.veryLightGray
    if (tokenLower.includes('list.inactive'))
      return base.gray
    if (tokenLower.includes('editorlinenumber'))
      return base.gray
    if (tokenLower.includes('editorlinenumber.active'))
      return base.lightGray
    if (tokenLower.includes('editorwhitespace') || token === 'editorWhitespace.foreground')
      return base.darkGray
    if (tokenLower.includes('editorruler') || token === 'editorRuler.foreground')
      return base.darkGray
    if (tokenLower.includes('editorbracketmatch.foreground') || token === 'editorBracketMatch.foreground')
      return base.tertiary
    if (tokenLower.includes('editorindentguide') || token === 'editorIndentGuide.background')
      return base.darkGray
    // Error, warning, info foregrounds
    if (tokenLower.includes('error.foreground') || token === 'editorError.foreground')
      return base.rawPrimary
    if (tokenLower.includes('warning.foreground') || token === 'editorWarning.foreground')
      return base.rawSecondary
    if (tokenLower.includes('info.foreground') || token === 'editorInfo.foreground')
      return base.rawTertiary
    if (tokenLower.includes('hint.foreground') || token === 'editorHint.foreground')
      return base.rawTertiary
    // Generic foreground fallback
    return base.veryLightGray
  }


  // CATEGORY 3: Border Colors

  if (tokenLower.includes('border')) {
    if (tokenLower.includes('tab.activeborder') || token === 'tab.activeBorder')
      return base.primary
    if (tokenLower.includes('tab.border') || token === 'tab.border')
      return base.darkGray
    if (tokenLower.includes('editorbracketmatch.border') || token === 'editorBracketMatch.border')
      return base.tertiary
    if (tokenLower.includes('statusbar'))
      return base.darkGray
    if (tokenLower.includes('activitybar'))
      return base.darkGray
    if (tokenLower.includes('sidebar'))
      return base.darkGray
    if (tokenLower.includes('panel'))
      return base.darkGray
    if (tokenLower.includes('widget'))
      return base.darkGray
    if (tokenLower.includes('input'))
      return base.darkGray
    if (tokenLower.includes('dropdown'))
      return base.darkGray
    if (tokenLower.includes('button'))
      return base.darkGray
    if (tokenLower.includes('list'))
      return base.darkGray
    if (tokenLower.includes('scrollbar'))
      return base.darkGray + '80'
    if (tokenLower.includes('minimap'))
      return base.darkGray
    if (tokenLower.includes('peekview'))
      return base.darkGray
    // Generic border fallback
    return base.darkGray
  }


  // CATEGORY 4: Highlight/Selection Colors

  if (tokenLower.includes('selection')) {
    if (tokenLower.includes('background'))
      return base.darkGray + '55'
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    return base.primary + '33'
  }

  if (tokenLower.includes('highlight')) {
    if (tokenLower.includes('line'))
      return base.darkGray + '22'
    if (tokenLower.includes('range'))
      return base.darkGray + '33'
    if (tokenLower.includes('symbol'))
      return base.tertiary + '33'
    if (tokenLower.includes('word'))
      return base.secondary + '33'
    if (tokenLower.includes('findmatch'))
      return base.primary + '44'
    return base.primary + '33'
  }


  // CATEGORY 5: Active/Hover Colors

  if (tokenLower.includes('active') || tokenLower.includes('hover') || tokenLower.includes('focus')) {
    if (tokenLower.includes('background'))
      return base.gray + '44'
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.primary
    return base.primary + '44'
  }


  // CATEGORY 6: Error/Warning/Info Colors

  if (tokenLower.includes('error')) {
    if (tokenLower.includes('background'))
      return base.rawPrimary + '22'
    if (tokenLower.includes('border'))
      return base.rawPrimary
    return base.rawPrimary
  }

  if (tokenLower.includes('warning')) {
    if (tokenLower.includes('background'))
      return base.rawSecondary + '22'
    if (tokenLower.includes('border'))
      return base.rawSecondary
    return base.rawSecondary
  }

  if (tokenLower.includes('info')) {
    if (tokenLower.includes('background'))
      return base.rawTertiary + '22'
    if (tokenLower.includes('border'))
      return base.rawTertiary
    return base.rawTertiary
  }


  // CATEGORY 7: Diff/Insert/Remove Colors

  if (tokenLower.includes('inserted') || tokenLower.includes('added')) {
    if (tokenLower.includes('background'))
      return base.rawSecondary + '33'
    if (tokenLower.includes('border'))
      return base.rawSecondary
    return base.rawSecondary
  }

  if (tokenLower.includes('removed') || tokenLower.includes('deleted')) {
    if (tokenLower.includes('background'))
      return base.rawPrimary + '33'
    if (tokenLower.includes('border'))
      return base.rawPrimary
    return base.rawPrimary
  }

  if (tokenLower.includes('modified') || tokenLower.includes('changed')) {
    if (tokenLower.includes('background'))
      return base.rawTertiary + '33'
    if (tokenLower.includes('border'))
      return base.rawTertiary
    return base.rawTertiary
  }


  // CATEGORY 8: Specific UI Elements

  if (tokenLower.includes('cursor')) {
    if (tokenLower.includes('background'))
      return base.primary + '66'
    return base.primary
  }

  if (tokenLower.includes('bracket')) {
    if (tokenLower.includes('match'))
      return base.tertiary + '33'
    if (tokenLower.includes('highlight.foreground'))
      return base.rawTertiary
    if (tokenLower.includes('pairguide'))
      return base.darkGray + '44'
    return base.tertiary
  }

  if (tokenLower.includes('indentguide')) {
    if (tokenLower.includes('active'))
      return base.gray
    return base.darkGray
  }

  if (tokenLower.includes('gutter')) {
    if (tokenLower.includes('background'))
      return base.background
    return base.darkGray
  }

  if (tokenLower.includes('ruler'))
    return base.darkGray

  if (tokenLower.includes('whitespace') || token === 'editorWhitespace.foreground')
    return base.darkGray


  // CATEGORY 9: Button Colors

  if (tokenLower.includes('button')) {
    if (tokenLower.includes('background')) {
      if (tokenLower.includes('hover'))
        return base.secondary
      if (tokenLower.includes('secondary'))
        return base.darkGray
      if (tokenLower.includes('prominent'))
        return base.rawSecondary
      return base.primary
    }
    if (tokenLower.includes('foreground')) {
      if (tokenLower.includes('secondary'))
        return base.veryLightGray
      return base.background
    }
    return base.darkGray
  }


  // CATEGORY 10: Status Bar Colors

  if (tokenLower.includes('statusbar') || tokenLower.includes('statusBar')) {
    if (tokenLower.includes('background')) {
      if (tokenLower.includes('debugging'))
        return base.secondary
      if (tokenLower.includes('nofolder'))
        return base.background
      if (tokenLower.includes('item')) {
        if (tokenLower.includes('error'))
          return base.rawPrimary
        if (tokenLower.includes('warning'))
          return base.rawSecondary
        if (tokenLower.includes('prominent'))
          return base.rawTertiary
        return base.darkGray
      }
      return base.background
    }
    if (tokenLower.includes('foreground')) {
      if (tokenLower.includes('debugging'))
        return base.background
      if (tokenLower.includes('nofolder'))
        return base.veryLightGray
      return base.veryLightGray
    }
    return base.darkGray
  }


  // CATEGORY 11: Tab Colors

  if (tokenLower.includes('tab') || tokenLower.includes('editorgroup')) {
    if (tokenLower.includes('activebackground'))
      return base.background
    if (tokenLower.includes('inactivebackground'))
      return base.darkGray
    if (tokenLower.includes('activeforeground'))
      return base.veryLightGray
    if (tokenLower.includes('inactiveforeground'))
      return base.gray
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('drop'))
      return base.background + '44'
    if (tokenLower.includes('empty'))
      return base.background
    return base.darkGray
  }


  // CATEGORY 12: Panel Colors

  if (tokenLower.includes('panel')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('title')) {
      if (tokenLower.includes('active'))
        return base.veryLightGray
      return base.gray
    }
    return base.darkGray
  }


  // CATEGORY 13: List/Tree Colors

  if (tokenLower.includes('list') || tokenLower.includes('tree')) {
    if (tokenLower.includes('background')) {
      if (tokenLower.includes('active') || tokenLower.includes('focus'))
        return base.darkGray
      if (tokenLower.includes('hover'))
        return base.gray + '33'
      if (tokenLower.includes('inactive'))
        return base.gray + '22'
      return base.background
    }
    if (tokenLower.includes('foreground')) {
      if (tokenLower.includes('active') || tokenLower.includes('focus'))
        return base.veryLightGray
      if (tokenLower.includes('inactive'))
        return base.gray
      if (tokenLower.includes('error'))
        return base.rawPrimary
      if (tokenLower.includes('warning'))
        return base.rawSecondary
      return base.veryLightGray
    }
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('highlight'))
      return base.primary
    return base.darkGray
  }


  // CATEGORY 14: Merge/Conflict Colors

  if (tokenLower.includes('merge')) {
    if (tokenLower.includes('current'))
      return base.rawSecondary + '33'
    if (tokenLower.includes('incoming'))
      return base.rawPrimary + '33'
    if (tokenLower.includes('common'))
      return base.rawTertiary + '33'
    if (tokenLower.includes('border'))
      return base.darkGray
    return base.darkGray
  }


  // CATEGORY 15: Miscellaneous

  if (tokenLower.includes('shadow'))
    return base.darkGray + '80'

  if (tokenLower.includes('opacity'))
    return '77'

  if (tokenLower.includes('sash') || tokenLower.includes('border'))
    return base.darkGray

  if (tokenLower.includes('dropdown')) {
    if (tokenLower.includes('listbackground'))
      return base.background
    return base.darkGray
  }

  if (tokenLower.includes('input')) {
    if (tokenLower.includes('option.active'))
      return base.primary
    return base.darkGray
  }

  if (tokenLower.includes('validation')) {
    if (tokenLower.includes('error'))
      return base.rawPrimary
    if (tokenLower.includes('warning'))
      return base.rawSecondary
    if (tokenLower.includes('info'))
      return base.rawTertiary
    return base.darkGray
  }

  if (tokenLower.includes('icon.foreground') || token === 'icon.foreground')
    return base.veryLightGray

  if (tokenLower.includes('checkbox') || tokenLower.includes('radio')) {
    if (tokenLower.includes('background'))
      return base.darkGray
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.gray
    return base.gray
  }

  if (tokenLower.includes('chart') || tokenLower.includes('gauge'))
    return base.primary

  if (tokenLower.includes('code') && tokenLower.includes('lens'))
    return base.gray

  if (tokenLower.includes('lightbulb'))
    return base.rawTertiary

  if (tokenLower.includes('suggest') || tokenLower.includes('hoverwidget')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('highlight'))
      return base.primary
    if (tokenLower.includes('selected'))
      return base.primary + '33'
    return base.darkGray
  }

  if (tokenLower.includes('peekview')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    return base.darkGray
  }

  if (tokenLower.includes('debug') || tokenLower.includes('exception')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('foreground')) {
      if (tokenLower.includes('error'))
        return base.rawPrimary
      if (tokenLower.includes('warning'))
        return base.rawSecondary
      return base.veryLightGray
    }
    if (tokenLower.includes('icon'))
      return base.rawPrimary
    return base.darkGray
  }


  // CATEGORY 16: Notification/Toast Colors

  if (tokenLower.includes('notification') || tokenLower.includes('toast') || tokenLower.includes('banner')) {
    if (tokenLower.includes('background'))
      return base.darkGray
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.darkGray
    return base.darkGray
  }


  // CATEGORY 17: Chat/Inline Colors

  if (tokenLower.includes('chat') || tokenLower.includes('inlinechat')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('avatar')) {
      if (tokenLower.includes('background'))
        return base.darkGray
      return base.veryLightGray
    }
    if (tokenLower.includes('inserted'))
      return base.rawSecondary + '44'
    if (tokenLower.includes('removed'))
      return base.rawPrimary + '44'
    return base.darkGray
  }


  // CATEGORY 18: Title Bar/Menu Bar Colors

  if (tokenLower.includes('titlebar') || tokenLower.includes('menubar') || tokenLower.includes('menu')) {
    if (tokenLower.includes('background'))
      return base.background
    if (tokenLower.includes('foreground'))
      return base.veryLightGray
    if (tokenLower.includes('border'))
      return base.darkGray
    if (tokenLower.includes('selection'))
      return base.primary + '44'
    return base.darkGray
  }


  // DEFAULT: Fallback to dark gray for unknown tokens

  return base.darkGray
}

/**
 * Build workbench colors from the base palette.
 * Now includes ALL VS Code color tokens with smart color assignment.
 */
function buildWorkbenchColors (base: BasePalette): WorkbenchColors {
  // First, define explicit mappings for important tokens (preserves existing behavior)
  const explicitColors: Record<string, string> = {
    'editor.background':                       base.background,
    'editor.foreground':                       base.veryLightGray,
    'editor.selectionBackground':              base.darkGray + '55',
    'editorCursor.foreground':                 base.primary,
    'editorLineNumber.foreground':             base.gray,
    'editorLineNumber.activeForeground':       base.lightGray,
    'editorGutter.background':                 base.background,
    'editorIndentGuide.background':            base.darkGray,
    'editorIndentGuide.activeBackground':      base.gray,
    'editorBracketMatch.background':           base.tertiary + '33',
    'editorBracketMatch.border':               base.tertiary,
    'editorWhitespace.foreground':             base.darkGray,
    'editorRuler.foreground':                  base.darkGray,
    'editorError.foreground':                  base.rawPrimary,
    'editorWarning.foreground':                base.rawSecondary,
    'editorInfo.foreground':                   base.rawTertiary,
    'scrollbarSlider.background':              base.darkGray + '80',
    'scrollbarSlider.hoverBackground':         base.gray + '80',
    'scrollbarSlider.activeBackground':        base.lightGray + '80',
    'tab.activeBackground':                    base.background,
    'tab.activeForeground':                    base.veryLightGray,
    'tab.inactiveBackground':                  base.darkGray,
    'tab.inactiveForeground':                  base.gray,
    'tab.border':                              base.darkGray,
    'tab.activeBorder':                        base.primary,
    'activityBar.background':                  base.background,
    'activityBar.foreground':                  base.veryLightGray,
    'activityBarBadge.background':             base.primary,
    'activityBarBadge.foreground':             base.background,
    'sideBar.background':                      base.background,
    'sideBar.foreground':                      base.veryLightGray,
    'sideBarSectionHeader.background':         base.darkGray,
    'statusBar.background':                    base.background,
    'statusBar.foreground':                    base.veryLightGray,
    'statusBar.debuggingBackground':           base.secondary,
    'statusBar.debuggingForeground':           base.background,
    'badge.background':                        base.primary,
    'badge.foreground':                        base.background,
    'button.background':                       base.primary,
    'button.foreground':                       base.background,
    'button.hoverBackground':                  base.secondary,
    'dropdown.background':                     base.darkGray,
    'dropdown.foreground':                     base.veryLightGray,
    'input.background':                        base.darkGray,
    'input.foreground':                        base.veryLightGray,
    'input.placeholderForeground':             base.gray,
    'list.activeSelectionBackground':          base.primary + '33',
    'list.activeSelectionForeground':          base.veryLightGray,
    'list.focusBackground':                    base.darkGray,
    'list.hoverBackground':                    base.gray + '33',
    'list.inactiveSelectionBackground':        base.gray + '33',
    'list.highlightForeground':                base.primary,
    'editorSuggestWidget.background':          base.background,
    'editorSuggestWidget.foreground':          base.veryLightGray,
    'editorSuggestWidget.highlightForeground': base.primary,
    'peekViewEditor.background':               base.background,
    'peekViewResult.background':               base.background,
    'peekViewTitle.background':                base.darkGray,
    'peekViewEditorGutter.background':         base.background,
    'peekViewResult.matchHighlightBackground': base.primary + '33',
    'editorLineNumber.dimmedForeground':       base.darkGray,
    'editorCodeLens.foreground':               base.gray,
    'editorLightBulb.foreground':              base.rawTertiary,
    'editorLightBulbAutoFix.foreground':       base.rawSecondary,
    'editorLink.activeForeground':             base.primary,
    'editorWordHighlightBackground':           base.secondary + '33',
    'editorWordHighlightStrongBackground':     base.primary + '33',
    'editor.findMatchBackground':              base.primary + '44',
    'editor.findMatchBorder':                  base.primary,
    'editor.findMatchHighlightBackground':     base.primary + '22',
    'editor.selectionHighlightBackground':     base.primary + '11',
    'editor.lineHighlightBackground':          base.darkGray + '22',
    'editor.lineHighlightBorder':              base.darkGray,
    'editorInlayHint.background':              base.background,
    'editorInlayHint.foreground':              base.gray,
    'editorInlayHint.typeForeground':          base.rawTertiary,
    'editorInlayHint.parameterForeground':     base.rawSecondary,
  }

  // Now add all 913+ tokens with smart color assignment
  const result: WorkbenchColors = { ...explicitColors }

  // Read all tokens from the documentation file
  const allTokens: string[] = [
    'actionBar.toggledBackground',
    'activityBar.activeBackground',
    'activityBar.activeBorder',
    'activityBar.activeFocusBorder',
    'activityBar.background',
    'activityBar.border',
    'activityBar.dropBorder',
    'activityBar.foreground',
    'activityBar.inactiveForeground',
    'activityBarBadge.background',
    'activityBarBadge.foreground',
    'activityBarTop.activeBackground',
    'activityBarTop.activeBorder',
    'activityBarTop.background',
    'activityBarTop.dropBorder',
    'activityBarTop.foreground',
    'activityBarTop.inactiveForeground',
    'activityErrorBadge.background',
    'activityErrorBadge.foreground',
    'activityWarningBadge.background',
    'activityWarningBadge.foreground',
    'badge.background',
    'badge.foreground',
    'banner.background',
    'banner.foreground',
    'banner.iconForeground',
    'breadcrumb.activeSelectionForeground',
    'breadcrumb.background',
    'breadcrumb.focusForeground',
    'breadcrumb.foreground',
    'breadcrumbPicker.background',
    'button.background',
    'button.border',
    'button.foreground',
    'button.hoverBackground',
    'button.secondaryBackground',
    'button.secondaryBorder',
    'button.secondaryForeground',
    'button.secondaryHoverBackground',
    'button.separator',
    'chart.axis',
    'chart.guide',
    'chart.line',
    'charts.blue',
    'charts.foreground',
    'charts.green',
    'charts.lines',
    'charts.orange',
    'charts.purple',
    'charts.red',
    'charts.yellow',
    'chat.avatarBackground',
    'chat.avatarForeground',
    'chat.checkpointSeparator',
    'chat.editedFileForeground',
    'chat.linesAddedForeground',
    'chat.linesRemovedForeground',
    'chat.requestBackground',
    'chat.requestBorder',
    'chat.requestBubbleBackground',
    'chat.requestBubbleHoverBackground',
    'chat.requestCodeBorder',
    'chat.slashCommandBackground',
    'chat.slashCommandForeground',
    'chat.thinkingShimmer',
    'chatManagement.sashBorder',
    'checkbox.background',
    'checkbox.border',
    'checkbox.disabled.background',
    'checkbox.disabled.foreground',
    'checkbox.foreground',
    'checkbox.selectBackground',
    'checkbox.selectBorder',
    'commandCenter.activeBackground',
    'commandCenter.activeBorder',
    'commandCenter.activeForeground',
    'commandCenter.background',
    'commandCenter.border',
    'commandCenter.debuggingBackground',
    'commandCenter.foreground',
    'commandCenter.inactiveBorder',
    'commandCenter.inactiveForeground',
    'debugConsole.errorForeground',
    'debugConsole.infoForeground',
    'debugConsole.sourceForeground',
    'debugConsole.warningForeground',
    'debugConsoleInputIcon.foreground',
    'debugExceptionWidget.background',
    'debugExceptionWidget.border',
    'debugIcon.breakpointCurrentStackframeForeground',
    'debugIcon.breakpointDisabledForeground',
    'debugIcon.breakpointForeground',
    'debugIcon.breakpointStackframeForeground',
    'debugIcon.breakpointUnverifiedForeground',
    'debugIcon.continueForeground',
    'debugIcon.disconnectForeground',
    'debugIcon.pauseForeground',
    'debugIcon.restartForeground',
    'debugIcon.startForeground',
    'debugIcon.stepBackForeground',
    'debugIcon.stepIntoForeground',
    'debugIcon.stepOutForeground',
    'debugIcon.stepOverForeground',
    'debugIcon.stopForeground',
    'debugToolBar.background',
    'debugToolBar.border',
    'debugView.exceptionLabelBackground',
    'debugView.exceptionLabelForeground',
    'debugView.stateLabelBackground',
    'debugView.stateLabelForeground',
    'debugView.valueChangedHighlight',
    'diffEditor.border',
    'diffEditor.diagonalFill',
    'diffEditor.insertedLineBackground',
    'diffEditor.insertedTextBackground',
    'diffEditor.insertedTextBorder',
    'diffEditor.move.border',
    'diffEditor.moveActive.border',
    'diffEditor.removedLineBackground',
    'diffEditor.removedTextBackground',
    'diffEditor.removedTextBorder',
    'diffEditor.unchangedCodeBackground',
    'diffEditor.unchangedRegionBackground',
    'diffEditor.unchangedRegionForeground',
    'diffEditor.unchangedRegionShadow',
    'diffEditorGutter.insertedLineBackground',
    'diffEditorGutter.removedLineBackground',
    'diffEditorOverview.insertedForeground',
    'diffEditorOverview.removedForeground',
    'dropdown.background',
    'dropdown.border',
    'dropdown.foreground',
    'dropdown.listBackground',
    'editor.background',
    'editor.compositionBorder',
    'editor.findMatchBackground',
    'editor.findMatchBorder',
    'editor.findMatchForeground',
    'editor.findMatchHighlightBackground',
    'editor.findMatchHighlightBorder',
    'editor.findMatchHighlightForeground',
    'editor.findRangeHighlightBackground',
    'editor.findRangeHighlightBorder',
    'editor.focusedStackFrameHighlightBackground',
    'editor.foldBackground',
    'editor.foldPlaceholderForeground',
    'editor.foreground',
    'editor.hoverHighlightBackground',
    'editor.inactiveLineHighlightBackground',
    'editor.inactiveSelectionBackground',
    'editor.inlineValuesBackground',
    'editor.inlineValuesForeground',
    'editor.lineHighlightBackground',
    'editor.lineHighlightBorder',
    'editor.linkedEditingBackground',
    'editor.placeholder.foreground',
    'editor.rangeHighlightBackground',
    'editor.rangeHighlightBorder',
    'editor.selectionBackground',
    'editor.selectionForeground',
    'editor.selectionHighlightBackground',
    'editor.selectionHighlightBorder',
    'editor.snippetFinalTabstopHighlightBackground',
    'editor.snippetFinalTabstopHighlightBorder',
    'editor.snippetTabstopHighlightBackground',
    'editor.snippetTabstopHighlightBorder',
    'editor.stackFrameHighlightBackground',
    'editor.symbolHighlightBackground',
    'editor.symbolHighlightBorder',
    'editor.wordHighlightBackground',
    'editor.wordHighlightBorder',
    'editor.wordHighlightStrongBackground',
    'editor.wordHighlightStrongBorder',
    'editor.wordHighlightTextBackground',
    'editor.wordHighlightTextBorder',
    'editorActionList.background',
    'editorActionList.focusBackground',
    'editorActionList.focusForeground',
    'editorActionList.foreground',
    'editorBracketHighlight.foreground1',
    'editorBracketHighlight.foreground2',
    'editorBracketHighlight.foreground3',
    'editorBracketHighlight.foreground4',
    'editorBracketHighlight.foreground5',
    'editorBracketHighlight.foreground6',
    'editorBracketHighlight.unexpectedBracket.foreground',
    'editorBracketMatch.background',
    'editorBracketMatch.border',
    'editorBracketMatch.foreground',
    'editorBracketPairGuide.activeBackground1',
    'editorBracketPairGuide.activeBackground2',
    'editorBracketPairGuide.activeBackground3',
    'editorBracketPairGuide.activeBackground4',
    'editorBracketPairGuide.activeBackground5',
    'editorBracketPairGuide.activeBackground6',
    'editorBracketPairGuide.background1',
    'editorBracketPairGuide.background2',
    'editorBracketPairGuide.background3',
    'editorBracketPairGuide.background4',
    'editorBracketPairGuide.background5',
    'editorBracketPairGuide.background6',
    'editorCodeLens.foreground',
    'editorCommentsWidget.rangeActiveBackground',
    'editorCommentsWidget.rangeBackground',
    'editorCommentsWidget.replyInputBackground',
    'editorCommentsWidget.resolvedBorder',
    'editorCommentsWidget.unresolvedBorder',
    'editorCursor.background',
    'editorCursor.foreground',
    'editorError.background',
    'editorError.border',
    'editorError.foreground',
    'editorGhostText.background',
    'editorGhostText.border',
    'editorGhostText.foreground',
    'editorGroup.border',
    'editorGroup.dropBackground',
    'editorGroup.dropIntoPromptBackground',
    'editorGroup.dropIntoPromptBorder',
    'editorGroup.dropIntoPromptForeground',
    'editorGroup.emptyBackground',
    'editorGroup.focusedEmptyBorder',
    'editorGroupHeader.border',
    'editorGroupHeader.noTabsBackground',
    'editorGroupHeader.tabsBackground',
    'editorGroupHeader.tabsBorder',
    'editorGutter.addedBackground',
    'editorGutter.addedSecondaryBackground',
    'editorGutter.background',
    'editorGutter.commentDraftGlyphForeground',
    'editorGutter.commentGlyphForeground',
    'editorGutter.commentRangeForeground',
    'editorGutter.commentUnresolvedGlyphForeground',
    'editorGutter.deletedBackground',
    'editorGutter.deletedSecondaryBackground',
    'editorGutter.foldingControlForeground',
    'editorGutter.itemBackground',
    'editorGutter.itemGlyphForeground',
    'editorGutter.modifiedBackground',
    'editorGutter.modifiedSecondaryBackground',
    'editorHint.border',
    'editorHint.foreground',
    'editorHoverWidget.background',
    'editorHoverWidget.border',
    'editorHoverWidget.foreground',
    'editorHoverWidget.highlightForeground',
    'editorHoverWidget.statusBarBackground',
    'editorIndentGuide.activeBackground',
    'editorIndentGuide.activeBackground1',
    'editorIndentGuide.activeBackground2',
    'editorIndentGuide.activeBackground3',
    'editorIndentGuide.activeBackground4',
    'editorIndentGuide.activeBackground5',
    'editorIndentGuide.activeBackground6',
    'editorIndentGuide.background',
    'editorIndentGuide.background1',
    'editorIndentGuide.background2',
    'editorIndentGuide.background3',
    'editorIndentGuide.background4',
    'editorIndentGuide.background5',
    'editorIndentGuide.background6',
    'editorInfo.background',
    'editorInfo.border',
    'editorInfo.foreground',
    'editorInlayHint.background',
    'editorInlayHint.foreground',
    'editorInlayHint.parameterBackground',
    'editorInlayHint.parameterForeground',
    'editorInlayHint.typeBackground',
    'editorInlayHint.typeForeground',
    'editorLightBulb.foreground',
    'editorLightBulbAi.foreground',
    'editorLightBulbAutoFix.foreground',
    'editorLineNumber.activeForeground',
    'editorLineNumber.dimmedForeground',
    'editorLineNumber.foreground',
    'editorLink.activeForeground',
    'editorMarkerNavigation.background',
    'editorMarkerNavigationError.background',
    'editorMarkerNavigationError.headerBackground',
    'editorMarkerNavigationInfo.background',
    'editorMarkerNavigationInfo.headerBackground',
    'editorMarkerNavigationWarning.background',
    'editorMarkerNavigationWarning.headerBackground',
    'editorMinimap.inlineChatInserted',
    'editorMultiCursor.primary.background',
    'editorMultiCursor.primary.foreground',
    'editorMultiCursor.secondary.background',
    'editorMultiCursor.secondary.foreground',
    'editorOverviewRuler.addedForeground',
    'editorOverviewRuler.background',
    'editorOverviewRuler.border',
    'editorOverviewRuler.bracketMatchForeground',
    'editorOverviewRuler.commentDraftForeground',
    'editorOverviewRuler.commentForeground',
    'editorOverviewRuler.commentUnresolvedForeground',
    'editorOverviewRuler.commonContentForeground',
    'editorOverviewRuler.currentContentForeground',
    'editorOverviewRuler.deletedForeground',
    'editorOverviewRuler.errorForeground',
    'editorOverviewRuler.findMatchForeground',
    'editorOverviewRuler.incomingContentForeground',
    'editorOverviewRuler.infoForeground',
    'editorOverviewRuler.inlineChatInserted',
    'editorOverviewRuler.inlineChatRemoved',
    'editorOverviewRuler.modifiedForeground',
    'editorOverviewRuler.rangeHighlightForeground',
    'editorOverviewRuler.selectionHighlightForeground',
    'editorOverviewRuler.warningForeground',
    'editorOverviewRuler.wordHighlightForeground',
    'editorOverviewRuler.wordHighlightStrongForeground',
    'editorOverviewRuler.wordHighlightTextForeground',
    'editorPane.background',
    'editorRuler.foreground',
    'editorStickyScroll.background',
    'editorStickyScroll.border',
    'editorStickyScroll.shadow',
    'editorStickyScrollGutter.background',
    'editorStickyScrollHover.background',
    'editorSuggestWidget.background',
    'editorSuggestWidget.border',
    'editorSuggestWidget.focusHighlightForeground',
    'editorSuggestWidget.foreground',
    'editorSuggestWidget.highlightForeground',
    'editorSuggestWidget.selectedBackground',
    'editorSuggestWidget.selectedForeground',
    'editorSuggestWidget.selectedIconForeground',
    'editorSuggestWidgetStatus.foreground',
    'editorUnicodeHighlight.background',
    'editorUnicodeHighlight.border',
    'editorUnnecessaryCode.border',
    'editorUnnecessaryCode.opacity',
    'editorWarning.background',
    'editorWarning.border',
    'editorWarning.foreground',
    'editorWhitespace.foreground',
    'editorWidget.background',
    'editorWidget.border',
    'editorWidget.foreground',
    'editorWidget.resizeBorder',
    'extensionBadge.remoteBackground',
    'extensionBadge.remoteForeground',
    'extensionButton.background',
    'extensionButton.border',
    'extensionButton.foreground',
    'extensionButton.hoverBackground',
    'extensionButton.prominentBackground',
    'extensionButton.prominentForeground',
    'extensionButton.prominentHoverBackground',
    'extensionButton.separator',
    'extensionIcon.preReleaseForeground',
    'extensionIcon.privateForeground',
    'extensionIcon.sponsorForeground',
    'extensionIcon.starForeground',
    'extensionIcon.verifiedForeground',
    'gauge.background',
    'gauge.border',
    'gauge.errorBackground',
    'gauge.errorForeground',
    'gauge.foreground',
    'gauge.warningBackground',
    'gauge.warningForeground',
    'icon.foreground',
    'inlineChat.background',
    'inlineChat.border',
    'inlineChat.foreground',
    'inlineChat.shadow',
    'inlineChatDiff.inserted',
    'inlineChatDiff.removed',
    'inlineChatInput.background',
    'inlineChatInput.border',
    'inlineChatInput.focusBorder',
    'inlineChatInput.placeholderForeground',
    'inlineEdit.gutterIndicator.background',
    'inlineEdit.gutterIndicator.primaryBackground',
    'inlineEdit.gutterIndicator.primaryBorder',
    'inlineEdit.gutterIndicator.primaryForeground',
    'inlineEdit.gutterIndicator.secondaryBackground',
    'inlineEdit.gutterIndicator.secondaryBorder',
    'inlineEdit.gutterIndicator.secondaryForeground',
    'inlineEdit.gutterIndicator.successfulBackground',
    'inlineEdit.gutterIndicator.successfulBorder',
    'inlineEdit.gutterIndicator.successfulForeground',
    'inlineEdit.modifiedBackground',
    'inlineEdit.modifiedBorder',
    'inlineEdit.modifiedChangedLineBackground',
    'inlineEdit.modifiedChangedTextBackground',
    'inlineEdit.originalBackground',
    'inlineEdit.originalBorder',
    'inlineEdit.originalChangedLineBackground',
    'inlineEdit.originalChangedTextBackground',
    'inlineEdit.tabWillAcceptModifiedBorder',
    'inlineEdit.tabWillAcceptOriginalBorder',
    'input.background',
    'input.border',
    'input.foreground',
    'input.placeholderForeground',
    'inputOption.activeBackground',
    'inputOption.activeBorder',
    'inputOption.activeForeground',
    'inputOption.hoverBackground',
    'inputValidation.errorBackground',
    'inputValidation.errorBorder',
    'inputValidation.errorForeground',
    'inputValidation.infoBackground',
    'inputValidation.infoBorder',
    'inputValidation.infoForeground',
    'inputValidation.warningBackground',
    'inputValidation.warningBorder',
    'inputValidation.warningForeground',
    'interactive.activeCodeBorder',
    'interactive.inactiveCodeBorder',
    'list.activeSelectionBackground',
    'list.activeSelectionForeground',
    'list.activeSelectionIconForeground',
    'list.deemphasizedForeground',
    'list.dropBackground',
    'list.dropBetweenBackground',
    'list.errorForeground',
    'list.filterMatchBackground',
    'list.filterMatchBorder',
    'list.focusAndSelectionOutline',
    'list.focusBackground',
    'list.focusForeground',
    'list.focusHighlightForeground',
    'list.focusOutline',
    'list.highlightForeground',
    'list.hoverBackground',
    'list.hoverForeground',
    'list.inactiveFocusBackground',
    'list.inactiveFocusOutline',
    'list.inactiveSelectionBackground',
    'list.inactiveSelectionForeground',
    'list.inactiveSelectionIconForeground',
    'list.invalidItemForeground',
    'list.warningForeground',
    'listFilterWidget.background',
    'listFilterWidget.noMatchesOutline',
    'listFilterWidget.outline',
    'listFilterWidget.shadow',
    'markdownAlert.caution.foreground',
    'markdownAlert.important.foreground',
    'markdownAlert.note.foreground',
    'markdownAlert.tip.foreground',
    'markdownAlert.warning.foreground',
    'merge.border',
    'merge.commonContentBackground',
    'merge.commonHeaderBackground',
    'merge.currentContentBackground',
    'merge.currentHeaderBackground',
    'merge.incomingContentBackground',
    'merge.incomingHeaderBackground',
    'mergeEditor.change.background',
    'mergeEditor.change.word.background',
    'mergeEditor.changeBase.background',
    'mergeEditor.changeBase.word.background',
    'mergeEditor.conflict.handled.minimapOverViewRuler',
    'mergeEditor.conflict.handledFocused.border',
    'mergeEditor.conflict.handledUnfocused.border',
    'mergeEditor.conflict.input1.background',
    'mergeEditor.conflict.input2.background',
    'mergeEditor.conflict.unhandled.minimapOverViewRuler',
    'mergeEditor.conflict.unhandledFocused.border',
    'mergeEditor.conflict.unhandledUnfocused.border',
    'mergeEditor.conflictingLines.background',
    'minimap.background',
    'minimap.chatEditHighlight',
    'minimap.errorHighlight',
    'minimap.findMatchHighlight',
    'minimap.foregroundOpacity',
    'minimap.infoHighlight',
    'minimap.selectionHighlight',
    'minimap.selectionOccurrenceHighlight',
    'minimap.warningHighlight',
    'minimapGutter.addedBackground',
    'minimapGutter.deletedBackground',
    'minimapGutter.modifiedBackground',
    'minimapSlider.activeBackground',
    'minimapSlider.background',
    'minimapSlider.hoverBackground',
    'multiDiffEditor.background',
    'multiDiffEditor.border',
    'multiDiffEditor.headerBackground',
    'notifications.background',
    'notifications.border',
    'notifications.foreground',
    'notificationsErrorIcon.foreground',
    'notificationsInfoIcon.foreground',
    'notificationsWarningIcon.foreground',
    'panel.background',
    'panel.border',
    'panel.dropBorder',
    'panelInput.border',
    'panelSection.border',
    'panelSection.dropBackground',
    'panelSectionHeader.background',
    'panelSectionHeader.foreground',
    'panelSectionHeader.border',
    'panelStickyScroll.background',
    'panelStickyScroll.border',
    'panelStickyScroll.shadow',
    'panelTitle.activeBorder',
    'panelTitle.activeForeground',
    'panelTitle.border',
    'panelTitle.inactiveForeground',
    'panelTitleBadge.background',
    'panelTitleBadge.foreground',
    'peekViewEditor.background',
    'peekViewEditorGutter.background',
    'peekViewEditor.matchHighlightBackground',
    'peekViewEditor.matchHighlightBorder',
    'peekViewEditorStickyScroll.background',
    'peekViewEditorStickyScrollGutter.background',
    'peekViewResult.background',
    'peekViewResult.fileForeground',
    'peekViewResult.lineForeground',
    'peekViewResult.matchHighlightBackground',
    'peekViewResult.selectionBackground',
    'peekViewResult.selectionForeground',
    'peekViewTitle.background',
    'peekViewTitleDescription.foreground',
    'peekViewTitleLabel.foreground',
    'progressBar.background',
    'problemsErrorIcon.foreground',
    'problemsInfoIcon.foreground',
    'problemsWarningIcon.foreground',
    'profileBadge.background',
    'profileBadge.foreground',
    'profiles.sashBorder',
    'search.resultsInfoForeground',
    'searchEditor.findMatchBackground',
    'searchEditor.findMatchBorder',
    'searchEditor.textInputBorder',
    'sideBar.background',
    'sideBar.border',
    'sideBar.dropBackground',
    'sideBar.foreground',
    'sideBarSectionHeader.background',
    'sideBarSectionHeader.border',
    'sideBarSectionHeader.foreground',
    'sideBarTitle.background',
    'sideBarTitle.border',
    'sideBarStickyScroll.background',
    'sideBarStickyScroll.border',
    'sideBarStickyScroll.shadow',
    'statusBar.background',
    'statusBar.border',
    'statusBar.debuggingBackground',
    'statusBar.debuggingBorder',
    'statusBar.debuggingForeground',
    'statusBar.foreground',
    'statusBar.noFolderBackground',
    'statusBar.noFolderBorder',
    'statusBar.noFolderForeground',
    'statusBarItem.activeBackground',
    'statusBarItem.compactHoverBackground',
    'statusBarItem.errorBackground',
    'statusBarItem.errorForeground',
    'statusBarItem.errorHoverBackground',
    'statusBarItem.errorHoverForeground',
    'statusBarItem.focusBorder',
    'statusBarItem.hoverBackground',
    'statusBarItem.hoverForeground',
    'statusBarItem.inactiveBackground',
    'statusBarItem.offlineBackground',
    'statusBarItem.offlineForeground',
    'statusBarItem.offlineHoverBackground',
    'statusBarItem.offlineHoverForeground',
    'statusBarItem.prominentBackground',
    'statusBarItem.prominentForeground',
    'statusBarItem.prominentHoverBackground',
    'statusBarItem.prominentHoverForeground',
    'statusBarItem.remoteBackground',
    'statusBarItem.remoteForeground',
    'statusBarItem.remoteHoverBackground',
    'statusBarItem.remoteHoverForeground',
    'statusBarItem.warningBackground',
    'statusBarItem.warningForeground',
    'statusBarItem.warningHoverBackground',
    'statusBarItem.warningHoverForeground',
    'tab.activeBackground',
    'tab.activeBorder',
    'tab.activeBorderTop',
    'tab.activeForeground',
    'tab.activeModifiedBorder',
    'tab.border',
    'tab.dropBackground',
    'tab.focusBorder',
    'tab.hoverBackground',
    'tab.hoverBorder',
    'tab.hoverForeground',
    'tab.inactiveBackground',
    'tab.inactiveForeground',
    'tab.inactiveModifiedBorder',
    'tab.lastPinnedBorder',
    'tab.selectedBorderTop',
    'tab.selectedBackground',
    'tab.selectedForeground',
    'tab.unfocusedActiveBackground',
    'tab.unfocusedActiveBorder',
    'tab.unfocusedActiveBorderTop',
    'tab.unfocusedActiveForeground',
    'tab.unfocusedActiveModifiedBorder',
    'tab.unfocusedHoverBackground',
    'tab.unfocusedHoverBorder',
    'tab.unfocusedHoverForeground',
    'tab.unfocusedInactiveBackground',
    'tab.unfocusedInactiveForeground',
    'tab.unfocusedInactiveModifiedBorder',
    'titleBar.activeBackground',
    'titleBar.activeForeground',
    'titleBar.border',
    'titleBar.inactiveBackground',
    'titleBar.inactiveForeground',
    'toolbar.activeBackground',
    'toolbar.hoverBackground',
    'toolbar.hoverOutline',
    'tree.indentGuidesStroke',
    'tree.inactiveIndentGuidesStroke',
    'tree.tableColumnsBorder',
    'tree.tableOddRowsBackground',
    'walkThrough.embeddedEditorBackground',
    'walkthrough.stepTitle.foreground',
    'welcomePage.background',
    'welcomePage.progress.background',
    'welcomePage.progress.foreground',
    'welcomePage.tileBackground',
    'welcomePage.tileBorder',
    'welcomePage.tileHoverBackground',
    'widget.border',
    'widget.shadow',
    'window.activeBorder',
    'window.inactiveBorder',
  ]

  // Add all tokens with smart color assignment
  for (const token of allTokens)
    if (!result[token])
      result[token] = getColorForToken(token, base)

  return result
}

/**
 * Build token color rules from semantic colors.
 */
function buildTokenColors (semantic: SemanticColors): TokenColors {
  const rules: TokenColorRule[] = [
    // Comments
    {
      scope:    [ 'comment', 'punctuation.definition.comment' ],
      settings: { foreground: semantic.comment, fontStyle: 'italic' },
    },

    // Strings
    {
      scope:    [ 'string', 'string.quoted', 'string.template', 'string.regexp' ],
      settings: { foreground: semantic.string },
    },

    // Keywords
    {
      scope: [
        'keyword',
        'keyword.control',
        'keyword.operator.new',
        'keyword.operator.delete',
        'keyword.operator instanceof',
        'keyword.operator typeof',
      ],
      settings: { foreground: semantic.keyword },
    },

    // Storage types
    {
      scope:    [ 'storage.type', 'storage.modifier', 'storage.class' ],
      settings: { foreground: semantic.storage },
    },

    // Functions
    {
      scope: [
        'entity.name.function',
        'support.function',
        'meta.function-call.generic',
        'variable.function',
      ],
      settings: { foreground: semantic.function },
    },

    // Variables
    {
      scope:    [ 'variable', 'variable.other.readwrite', 'meta.variable' ],
      settings: { foreground: semantic.variable },
    },

    // Parameters
    {
      scope:    [ 'variable.parameter', 'meta.parameter' ],
      settings: { foreground: semantic.parameter },
    },

    // Types and classes
    {
      scope: [
        'entity.name.type',
        'entity.name.class',
        'support.class',
        'support.type',
        'meta.class',
      ],
      settings: { foreground: semantic.type },
    },

    // Interfaces
    {
      scope:    [ 'support.interface', 'entity.other.inherited-class' ],
      settings: { foreground: semantic.interface },
    },

    // Methods
    {
      scope:    [ 'entity.name.method', 'meta.method-call' ],
      settings: { foreground: semantic.method },
    },

    // Properties
    {
      scope:    [ 'entity.other.attribute-name', 'meta.object-literal.key' ],
      settings: { foreground: semantic.property },
    },

    // Numbers
    {
      scope:    [ 'constant.numeric', 'constant.language' ],
      settings: { foreground: semantic.number },
    },

    // Constants
    {
      scope:    [ 'constant.other', 'variable.other.constant' ],
      settings: { foreground: semantic.constant },
    },

    // Operators and punctuation
    {
      scope: [
        'keyword.operator',
        'punctuation.separator',
        'punctuation.terminator',
        'punctuation.definition.parameters',
        'punctuation.definition.block',
        'punctuation.accessor',
      ],
      settings: { foreground: semantic.operator },
    },

    // Tags (HTML/XML)
    {
      scope:    [ 'entity.name.tag', 'meta.tag' ],
      settings: { foreground: semantic.tag },
    },

    // Attributes (HTML/XML)
    {
      scope:    [ 'entity.other.attribute-name', 'meta.attribute' ],
      settings: { foreground: semantic.attribute },
    },

    // Punctuation
    {
      scope:    [ 'punctuation' ],
      settings: { foreground: semantic.punctuation },
    },
  ]

  return { textMateRules: rules }
}

/**
 * Generate a complete theme definition from settings.
 */
export function generateTheme (settings: HueShiftSettings): ThemeDefinition {
  const validated = validateSettings(settings)
  const base = calculateBasePalette(validated)
  const semantic = calculateSemanticColors(base, validated)

  // Determine theme type based on background luminance
  const [ , , bgL ] = hexToHsl(base.background)
  const type: 'light' | 'dark' | 'hc' = bgL < 0.5 ? 'dark' : 'light'

  return {
    name:                 'Hue Shift',
    type,
    semanticHighlighting: true,
    colors:               buildWorkbenchColors(base),
    tokenColors:          buildTokenColors(semantic),
  }
}

/**
 * Get the full color palette (base + semantic) from settings.
 * This is the complete output combining all calculated colors.
 */
export function getPalette (settings: HueShiftSettings): ColorPalette {
  const validated = validateSettings(settings)
  const base = calculateBasePalette(validated)
  const semantic = calculateSemanticColors(base, validated)

  return {
    ...base,
    ...semantic,
  }
}

/**
 * Create a pre-configured theme with a name.
 */
export function createNamedTheme (
  name: string,
  settings: Partial<HueShiftSettings>,
): ThemeDefinition {
  const fullSettings = validateSettings(settings)
  const theme = generateTheme(fullSettings)
  theme.name = name
  return theme
}

// Re-export computePalette for backwards compatibility
import { computePalette as legacyComputePalette } from './ColorEngine'


export { legacyComputePalette as computePalette }
