import { Component, computed, input } from '@angular/core';
import { FoodArt } from '../api/models';

/**
 * Plats dessinés en CSS (pizza, burger, bol…) : le style graphique de FoodGo à la place des photos.
 * Usage : <app-food-art kind="pizza" [size]="120" />
 */
@Component({
  selector: 'app-food-art',
  template: `
    <div class="art" [style.width.px]="size()" [style.height.px]="size()" aria-hidden="true">
      @switch (kind()) {
        @case ('pizza') {
          <div class="pizza">
            <i style="left:18%;top:20%;width:22%"></i><i style="left:55%;top:14%;width:18%"></i>
            <i style="left:36%;top:50%;width:24%"></i><i style="left:64%;top:52%;width:15%"></i>
            <b style="left:16%;top:60%"></b><b style="left:60%;top:34%;transform:rotate(40deg)"></b>
          </div>
        }
        @case ('burger') {
          <div class="burger"><span class="bun"></span><span class="salad"></span><span class="meat"></span><span class="cheese"></span><span class="bun2"></span></div>
        }
        @case ('lablabi') {
          <div class="bowl lab"><span class="soup"></span><span class="egg"></span><span class="base"></span></div>
        }
        @case ('bowl') {
          <div class="bowl healthy"><span class="b1"></span><span class="b2"></span><span class="b3"></span><span class="base"></span></div>
        }
        @case ('drink') {
          <div class="drink"><span class="straw"></span><span class="cup"></span></div>
        }
        @case ('fries') {
          <div class="fries"><i></i><i></i><i></i><i></i><span class="box"></span></div>
        }
        @default {
          <div class="dessert"><span class="cream"></span><span class="cake"></span></div>
        }
      }
    </div>
  `,
  styles: `
    .art { position: relative; flex: 0 0 auto; }
    .art > div { position: absolute; inset: 0; }
    .pizza { border-radius: 50%; background: #FDBA4D; border: calc(var(--s) * .07) solid #E8892B; box-sizing: border-box; }
    .pizza i { position: absolute; aspect-ratio: 1; border-radius: 50%; background: #D6453D; }
    .pizza b { position: absolute; width: 16%; height: 8%; border-radius: 99px 0; background: #2A9D6F; }
    .burger { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3%; }
    .burger span { width: 86%; border-radius: 8px; }
    .burger .bun { height: 30%; border-radius: 999px 999px 10px 10px; background: #F4A261; width: 80%; }
    .burger .salad { height: 8%; background: #2A9D6F; width: 92%; }
    .burger .meat { height: 15%; background: #5B2A1A; }
    .burger .cheese { height: 6%; background: #FDBA4D; width: 92%; }
    .burger .bun2 { height: 16%; background: #F4A261; width: 80%; border-radius: 6px 6px 14px 14px; }
    .bowl .base { position: absolute; left: 8%; right: 8%; bottom: 14%; height: 42%; border-radius: 0 0 999px 999px; }
    .lab .base { background: #E4572E; }
    .lab .soup { position: absolute; left: 12%; right: 12%; top: 34%; height: 16%; border-radius: 50%; background: #F4A261; }
    .lab .egg { position: absolute; left: 40%; top: 30%; width: 20%; height: 18%; border-radius: 50%; background: #FFFFFF; box-shadow: inset 0 0 0 calc(var(--s) * .045) #FFFFFF, inset 0 0 0 99px #FDBA4D; }
    .healthy .base { background: #FBF7F2; }
    .healthy span:not(.base) { position: absolute; width: 26%; aspect-ratio: 1; border-radius: 50%; top: 26%; }
    .healthy .b1 { left: 16%; background: #2A9D6F; }
    .healthy .b2 { left: 37%; top: 20% !important; background: #F4A261; }
    .healthy .b3 { left: 58%; background: #F7B9A0; }
    .drink .cup { position: absolute; left: 30%; right: 30%; top: 26%; bottom: 10%; background: #E4572E; border-radius: 8px 8px 18px 18px; border: 3px solid #2B2D42; }
    .drink .straw { position: absolute; left: 52%; top: 8%; width: 7%; height: 30%; background: #FCE3D6; border: 2px solid #2B2D42; transform: rotate(12deg); }
    .fries .box { position: absolute; left: 24%; right: 24%; bottom: 10%; height: 46%; background: #E4572E; border: 3px solid #2B2D42; border-radius: 6px 6px 16px 16px; }
    .fries i { position: absolute; bottom: 40%; width: 9%; height: 38%; background: #FDBA4D; border: 2px solid #2B2D42; border-radius: 4px; }
    .fries i:nth-child(1) { left: 30%; transform: rotate(-10deg); } .fries i:nth-child(2) { left: 42%; height: 44%; }
    .fries i:nth-child(3) { left: 54%; transform: rotate(8deg); } .fries i:nth-child(4) { left: 64%; height: 34%; transform: rotate(14deg); }
    .dessert .cake { position: absolute; left: 20%; right: 20%; bottom: 14%; height: 34%; background: #F4A261; border-radius: 10px; }
    .dessert .cream { position: absolute; left: 16%; right: 16%; top: 30%; height: 26%; background: #FFFFFF; border-radius: 999px 999px 10px 10px; }
  `,
  host: { '[style.--s]': 'sizePx()' },
})
export class FoodArtComponent {
  readonly kind = input<string>('pizza');
  readonly size = input<number>(120);
  protected readonly sizePx = computed(() => this.size() + 'px');
}
