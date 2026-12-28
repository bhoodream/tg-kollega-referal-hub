// Lucide 1.17 does not expose icon node data from its main entry (components
// carry no iconNode, deep paths ship no types), so this module owns the deep
// imports and their declarations for the whole workspace. When lucide is
// upgraded, only this file and lucideIconNodes.d.ts change.
import { __iconNode as circle_alert_node } from 'lucide-react/dist/esm/icons/circle-alert.mjs'
import { __iconNode as circle_check_node } from 'lucide-react/dist/esm/icons/circle-check.mjs'
import { __iconNode as circle_x_node } from 'lucide-react/dist/esm/icons/circle-x.mjs'
import { __iconNode as chart_column_node } from 'lucide-react/dist/esm/icons/chart-column.mjs'
import { __iconNode as chart_no_axes_column_increasing_node } from 'lucide-react/dist/esm/icons/chart-no-axes-column-increasing.mjs'
import { __iconNode as triangle_alert_node } from 'lucide-react/dist/esm/icons/triangle-alert.mjs'
import { __iconNode as house_node } from 'lucide-react/dist/esm/icons/house.mjs'
import { __iconNode as loader_circle_node } from 'lucide-react/dist/esm/icons/loader-circle.mjs'
import { __iconNode as arrow_left_node } from 'lucide-react/dist/esm/icons/arrow-left.mjs'
import { __iconNode as arrow_right_node } from 'lucide-react/dist/esm/icons/arrow-right.mjs'
import { __iconNode as arrow_right_left_node } from 'lucide-react/dist/esm/icons/arrow-right-left.mjs'
import { __iconNode as book_open_node } from 'lucide-react/dist/esm/icons/book-open.mjs'
import { __iconNode as calculator_node } from 'lucide-react/dist/esm/icons/calculator.mjs'
import { __iconNode as check_node } from 'lucide-react/dist/esm/icons/check.mjs'
import { __iconNode as chevron_left_node } from 'lucide-react/dist/esm/icons/chevron-left.mjs'
import { __iconNode as chevron_right_node } from 'lucide-react/dist/esm/icons/chevron-right.mjs'
import { __iconNode as clock_node } from 'lucide-react/dist/esm/icons/clock.mjs'
import { __iconNode as code_node } from 'lucide-react/dist/esm/icons/code.mjs'
import { __iconNode as download_node } from 'lucide-react/dist/esm/icons/download.mjs'
import { __iconNode as file_search_node } from 'lucide-react/dist/esm/icons/file-search.mjs'
import { __iconNode as file_text_node } from 'lucide-react/dist/esm/icons/file-text.mjs'
import { __iconNode as globe_node } from 'lucide-react/dist/esm/icons/globe.mjs'
import { __iconNode as list_node } from 'lucide-react/dist/esm/icons/list.mjs'
import { __iconNode as log_in_node } from 'lucide-react/dist/esm/icons/log-in.mjs'
import { __iconNode as log_out_node } from 'lucide-react/dist/esm/icons/log-out.mjs'
import { __iconNode as mail_node } from 'lucide-react/dist/esm/icons/mail.mjs'
import { __iconNode as menu_node } from 'lucide-react/dist/esm/icons/menu.mjs'
import { __iconNode as message_square_node } from 'lucide-react/dist/esm/icons/message-square.mjs'
import { __iconNode as refresh_cw_node } from 'lucide-react/dist/esm/icons/refresh-cw.mjs'
import { __iconNode as rocket_node } from 'lucide-react/dist/esm/icons/rocket.mjs'
import { __iconNode as search_node } from 'lucide-react/dist/esm/icons/search.mjs'
import { __iconNode as settings_node } from 'lucide-react/dist/esm/icons/settings.mjs'
import { __iconNode as shield_node } from 'lucide-react/dist/esm/icons/shield.mjs'
import { __iconNode as shield_check_node } from 'lucide-react/dist/esm/icons/shield-check.mjs'
import { __iconNode as trash_2_node } from 'lucide-react/dist/esm/icons/trash-2.mjs'
import { __iconNode as upload_node } from 'lucide-react/dist/esm/icons/upload.mjs'
import { __iconNode as user_node } from 'lucide-react/dist/esm/icons/user.mjs'
import { __iconNode as x_node } from 'lucide-react/dist/esm/icons/x.mjs'
import { __iconNode as zap_node } from 'lucide-react/dist/esm/icons/zap.mjs'

/**
 * Canonical lucide icon names (kebab, 1.17 file names) mapped to their node
 * data. Deprecated aliases (x-circle, alert-circle, bar-chart-3, ...) are
 * default-only shims in lucide 1.17 and carry no __iconNode — always use the
 * canonical name here.
 */
export const LUCIDE_ICON_NODES = {
  'arrow-left': arrow_left_node,
  'arrow-right': arrow_right_node,
  'arrow-right-left': arrow_right_left_node,
  'book-open': book_open_node,
  calculator: calculator_node,
  'chart-column': chart_column_node,
  'chart-no-axes-column-increasing': chart_no_axes_column_increasing_node,
  check: check_node,
  'chevron-left': chevron_left_node,
  'chevron-right': chevron_right_node,
  'circle-alert': circle_alert_node,
  'circle-check': circle_check_node,
  'circle-x': circle_x_node,
  clock: clock_node,
  code: code_node,
  download: download_node,
  'file-search': file_search_node,
  'file-text': file_text_node,
  globe: globe_node,
  house: house_node,
  list: list_node,
  'loader-circle': loader_circle_node,
  'log-in': log_in_node,
  'log-out': log_out_node,
  mail: mail_node,
  menu: menu_node,
  'message-square': message_square_node,
  'refresh-cw': refresh_cw_node,
  rocket: rocket_node,
  search: search_node,
  settings: settings_node,
  shield: shield_node,
  'shield-check': shield_check_node,
  'trash-2': trash_2_node,
  'triangle-alert': triangle_alert_node,
  upload: upload_node,
  user: user_node,
  x: x_node,
  zap: zap_node,
}

export function getLucideIconNode(name) {
  return LUCIDE_ICON_NODES[name]
}
