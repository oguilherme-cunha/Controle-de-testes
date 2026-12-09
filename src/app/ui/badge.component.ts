import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { VisualStatus } from './status-visual';

/** Selo colorido de status. */
@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class.badge-contorno]="status().contorno" [style.--c]="status().cor">{{
    status().rotulo
  }}</span>`,
})
export class BadgeComponent {
  readonly status = input.required<VisualStatus>();
}
