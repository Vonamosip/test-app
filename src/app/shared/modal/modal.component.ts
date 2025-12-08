import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Store } from '@ngrx/store';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, Observable, of } from 'rxjs';
import { filter, map, switchMap, takeUntil, tap, throttleTime, startWith } from 'rxjs/operators';
import * as CharacterSelectors from '../../store/character.selector';
import * as CharacterActions from '../../store/characters.actions';
import { ChangedCanvasCharacter, Vector } from '../../interfaces/canvas.interface';

import { CanvasState, RECTANGLE_COLOR } from '../../interfaces/canvas.enum';
import { Figure } from '../../classes/figure.class';
import { environment } from '../../../environments/environment.development';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './modal.component.html',
  styleUrls: ['./modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ModalComponent implements OnInit, AfterViewInit {
  private readonly store = inject(Store);
  private readonly destroyRef = inject(DestroyRef);
  private readonly DESIGN_DIMENSIONS = { width: 1200, height: 850 };
  private readonly CLOSING_RADIUS = 15;

  public activeCharacter = this.store.selectSignal(CharacterSelectors.selectSelectedCharacter);
  public scaleFactor = signal<number>(1);

  protected readonly colorPalette = RECTANGLE_COLOR;
  protected colorControl = new FormControl(this.colorPalette.red);

  private savedCanvasData: ChangedCanvasCharacter[] = [];
  private figures: Figure[] = [];
  private currentMode = signal<CanvasState>(CanvasState.idle);
  private activeFigure: Figure | null = null;
  private tempPoints: Vector[] = [];

  private canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private get canvasEl() { return this.canvasRef().nativeElement; }
  private get ctx() { return this.canvasEl.getContext('2d') as CanvasRenderingContext2D; }

  ngOnInit(): void {
    this.subscribeToStoreUpdates();
  }
//
  ngAfterViewInit(): void {
    if (this.activeCharacter()) {
        this.initCanvasEnvironment();
        this.initInteractions();
    }
  }

  private subscribeToStoreUpdates(): void {
    this.store.select(CharacterSelectors.selectChangedCharacters)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(data => this.savedCanvasData = [...data]);
  }

  private initCanvasEnvironment(): void {
    const char = this.activeCharacter();
    if (!char) return;

    const bgImage = new Image();
    bgImage.src = `${environment.ApiCdn}/500${char.portrait_path}`;

    bgImage.onload = () => {
      this.setCanvasDimensions(bgImage.naturalWidth, bgImage.naturalHeight);
      this.setCanvasBackground(bgImage.src);
      this.restoreFigures(char.id);
    };

    fromEvent(window, 'resize')
      .pipe(startWith(null), throttleTime(100), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.recalculateScale());
  }

  private setCanvasDimensions(width: number, height: number): void {
    this.canvasEl.width = width;
    this.canvasEl.height = height;
  }

  private setCanvasBackground(url: string): void {
    this.canvasEl.style.backgroundImage = `url('${url}')`;
    this.canvasEl.style.backgroundSize = 'contain';
    this.canvasEl.style.backgroundRepeat = 'no-repeat';
  }

  private restoreFigures(charId: number): void {
    const charData = this.savedCanvasData.find(c => c.characterId === charId);
    if (charData?.canvas) {
      this.figures = charData.canvas.map(f => new Figure(f.vertices, f.rotation, f.fillColor));
      this.redrawCanvas();
    }
  }

  private recalculateScale(): void {
    const { innerWidth, innerHeight } = window;
    const scaleX = (innerWidth * 0.95) / this.DESIGN_DIMENSIONS.width;
    const scaleY = (innerHeight * 0.95) / this.DESIGN_DIMENSIONS.height;
    this.scaleFactor.set(Math.min(scaleX, scaleY));
  }

  private initInteractions(): void {
    const mouseDown$ = fromEvent<MouseEvent>(this.canvasEl, 'mousedown');
    const mouseMove$ = fromEvent<MouseEvent>(document, 'mousemove');
    const mouseUp$ = fromEvent<MouseEvent>(document, 'mouseup');

    mouseMove$.pipe(
      takeUntilDestroyed(this.destroyRef),
      filter(() => this.isInteractiveMode())
    ).subscribe(e => this.updateCursorStyle(e));

    mouseDown$.pipe(
      takeUntilDestroyed(this.destroyRef),
      map(e => this.getPointerPos(e)),
      switchMap(startPos => {
        const action = this.determineAction(startPos);

        switch (action) {
          case 'rotate':
            return this.handleRotation(startPos, mouseMove$, mouseUp$);
          case 'move':
            return this.handleMovement(startPos, mouseMove$, mouseUp$);
          case 'draw':
            return this.handleDrawing(startPos, mouseMove$);
          default:
            this.deselectAll();
            return of(null);
        }
      })
    ).subscribe();
  }

  private handleMovement(startPos: Vector, move$: Observable<MouseEvent>, up$: Observable<MouseEvent>) {
    this.setMode(CanvasState.drag, 'grabbing');
    let lastPos = startPos;

    return move$.pipe(
      map((e: MouseEvent) => this.getPointerPos(e)),
      tap((currPos: Vector) => {
        if (this.activeFigure) {
          const dx = currPos.x - lastPos.x;
          const dy = currPos.y - lastPos.y;
          this.activeFigure.translate(dx, dy);
          this.redrawCanvas();
          lastPos = currPos;
        }
      }),
      takeUntil(up$.pipe(tap(() => this.setMode(CanvasState.idle, 'grab'))))
    );
  }

  private handleRotation(startPos: Vector, move$: Observable<MouseEvent>, up$: Observable<MouseEvent>) {
    this.setMode(CanvasState.drag, 'move');

    return move$.pipe(
      map((e: MouseEvent) => this.getPointerPos(e)),
      tap((currPos: Vector) => {
         if (this.activeFigure) {
           this.activeFigure.rotation = this.activeFigure.getAngleForRotation(currPos.x, currPos.y);
           this.redrawCanvas();
         }
      }),
      takeUntil(up$.pipe(tap(() => this.setMode(CanvasState.idle, 'default'))))
    );
  }

  private handleDrawing(pos: Vector, move$: Observable<MouseEvent>) {
    if (this.currentMode() !== CanvasState.drawing) {
        this.setMode(CanvasState.drawing, 'crosshair');
        this.tempPoints = [pos];
        return of(null);
    }

    if (this.shouldCloseShape(pos)) {
        this.finalizeShape();
    } else {
        this.tempPoints.push(pos);
        this.drawPreview(pos);

        return move$.pipe(
             takeUntil(fromEvent(this.canvasEl, 'mousedown')),
             tap((e: MouseEvent) => this.drawPreview(this.getPointerPos(e)))
        );
    }
    return of(null);
  }

  private determineAction(pos: Vector): 'rotate' | 'move' | 'draw' | 'idle' {
    const rotateTarget = this.figures.find(f => f.isPointerNearRotationHandle(this.ctx, pos.x, pos.y));
    if (rotateTarget) {
      this.activeFigure = rotateTarget;
      return 'rotate';
    }

    const moveTarget = this.figures.find(f => f.isPointerOver(this.ctx, pos.x, pos.y));
    if (moveTarget) {
      this.activeFigure = moveTarget;
      return 'move';
    }

    return (this.currentMode() === CanvasState.drawing || this.currentMode() === CanvasState.idle)
           ? 'draw' : 'idle';
  }

  private shouldCloseShape(pos: Vector): boolean {
    if (this.tempPoints.length < 3) return false;
    const start = this.tempPoints[0];
    const dist = Math.hypot(pos.x - start.x, pos.y - start.y);
    return dist <= this.CLOSING_RADIUS;
  }

  private finalizeShape(): void {
    const newFigure = new Figure([...this.tempPoints], 0, this.getCurrentColor());
    this.figures.push(newFigure);
    this.activeFigure = newFigure;
    this.tempPoints = [];
    this.setMode(CanvasState.idle, 'default');
    this.redrawCanvas();
  }

  private drawPreview(cursorPos: Vector): void {
    this.redrawCanvas();
    this.drawPolyline(this.tempPoints, this.getCurrentColor(), cursorPos);
  }

  private redrawCanvas(): void {
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.figures.forEach(f => f.render(this.ctx));
    if (this.activeFigure) this.activeFigure.drawSelectionFrame(this.ctx);
  }

  private drawPolyline(points: Vector[], color: string, nextPoint?: Vector): void {
    this.ctx.beginPath();
    this.ctx.strokeStyle = `rgba(${color}, 1)`;
    this.ctx.lineWidth = 2;

    if (points.length > 0) {
        this.ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) this.ctx.lineTo(points[i].x, points[i].y);
    }

    if (nextPoint && points.length > 0) {
        this.ctx.lineTo(nextPoint.x, nextPoint.y);
    }
    this.ctx.stroke();
  }

  private updateCursorStyle(e: MouseEvent): void {
    const { x, y } = this.getPointerPos(e);
    let cursor = 'default';

    if (this.figures.some(f => f.isPointerNearRotationHandle(this.ctx, x, y))) cursor = 'move';
    else if (this.figures.some(f => f.isPointerOver(this.ctx, x, y))) cursor = 'grab';
    else if (this.currentMode() === CanvasState.drawing) cursor = 'crosshair';

    if (this.canvasEl.style.cursor !== cursor) this.canvasEl.style.cursor = cursor;
  }

  private getPointerPos(e: MouseEvent): Vector {
    const rect = this.canvasEl.getBoundingClientRect();
    const scaleX = this.canvasEl.width / rect.width;
    const scaleY = this.canvasEl.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }

  private setMode(mode: CanvasState, cursor: string): void {
    this.currentMode.set(mode);
    this.canvasEl.style.cursor = cursor;
  }

  private deselectAll(): void {
    this.activeFigure = null;
    this.redrawCanvas();
  }

  private isInteractiveMode(): boolean {
      return this.currentMode() !== CanvasState.drag;
  }

  private getCurrentColor(): string {
      return this.colorControl.value || this.colorPalette.red;
  }

  public saveAndClose(): void {
    const charId = this.activeCharacter()?.id;
    if (!charId) return;

    const snapshot: ChangedCanvasCharacter = {
        characterId: charId,
        canvas: this.figures.map(({ vertices, rotation, fillColor }) => ({ vertices, rotation, fillColor }))
    };

    const updatedList = this.savedCanvasData.some(c => c.characterId === charId)
        ? this.savedCanvasData.map(c => c.characterId === charId ? snapshot : c)
        : [...this.savedCanvasData, snapshot];

    this.store.dispatch(CharacterActions.updateChangedCharacters({ changedCharacters: updatedList }));
    this.close();
  }

  public resetCanvas(): void {
    this.figures = [];
    this.tempPoints = [];
    this.activeFigure = null;
    this.redrawCanvas();
  }

  public close(): void {
    this.store.dispatch(CharacterActions.clearSelection());
  }
}
