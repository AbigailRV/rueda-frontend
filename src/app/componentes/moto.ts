import { Component, input } from '@angular/core';

@Component({
  selector: 'app-moto',
  template: `
    <svg viewBox="20 14 440 252" aria-hidden="true">
      <path d="M304 74L370 214" stroke="#5b6786" stroke-width="13" stroke-linecap="round" />
      @for (x of [112, 370]; track x) {
        <circle [attr.cx]="x" cy="214" r="46" fill="#14213d" />
        <circle [attr.cx]="x" cy="214" r="29" fill="#e8ecf5" />
        <circle [attr.cx]="x" cy="214" r="17" fill="#5b6786" />
        <circle [attr.cx]="x" cy="214" r="6" fill="#e8ecf5" />
      }
      <path d="M60 176C56 130 92 108 142 108H232C238 142 216 178 206 200H296C290 150 288 108 296 66C328 72 342 108 350 148C354 178 336 202 322 226H168C166 188 144 166 112 166C92 166 74 168 60 176Z" [attr.fill]="color()" />
      <path d="M206 200H296L299 213H201Z" fill="#14213d" opacity=".22" />
      <path d="M316 190C324 154 366 144 402 164L420 182C394 168 350 168 334 200Z" [attr.fill]="color()" />
      <path d="M84 110C86 90 112 84 142 84H222C242 84 246 104 232 112H92C86 112 84 112 84 110Z" fill="#14213d" />
      <path d="M306 74L296 40L262 34" fill="none" stroke="#14213d" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M298 44L284 20" stroke="#14213d" stroke-width="5" stroke-linecap="round" /><ellipse cx="282" cy="20" rx="13" ry="8" fill="#5b6786" />
      <path d="M318 78C334 78 344 88 344 102L326 104Z" fill="#fff6d1" stroke="#14213d" stroke-width="4" stroke-linejoin="round" />
      <path d="M160 122L140 152H164L150 178" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M62 138L38 148" stroke="#14213d" stroke-width="6" stroke-linecap="round" /><rect x="26" y="140" width="13" height="32" rx="2" fill="#fff" stroke="#14213d" stroke-width="3" />
    </svg>`,
  styles: ':host { display: block; } svg { display: block; width: 100%; height: auto; }',
})
export class Moto {
  color = input('#d43d3d');
}
