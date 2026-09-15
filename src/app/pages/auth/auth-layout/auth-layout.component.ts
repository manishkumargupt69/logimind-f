import { Component, ElementRef, ViewChild, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './auth-layout.component.html',
  styleUrls: ['./auth-layout.component.scss']
})
export class AuthLayoutComponent implements OnInit, OnDestroy {
  @ViewChild('heroCanvas') set heroCanvas(content: ElementRef<HTMLCanvasElement>) {
    if (content) {
      this.canvasRef = content;
      this.initCanvas();
    }
  }

  private canvasRef?: ElementRef<HTMLCanvasElement>;
  private ctx!: CanvasRenderingContext2D;
  private animationFrameId?: number;
  private mouseX = 0;
  private mouseY = 0;
  private targetMouseX = 0;
  private time = 0;
  readonly brandName = 'LOGINETRA';
  
  // Animation Objects
  private trucks: any[] = [];
  private planes: any[] = [];
  private ships: any[] = [];
  private forklifts: any[] = [];

  ngOnInit() {}

  ngOnDestroy() {
    this.cleanupCanvas();
    window.removeEventListener('resize', this.resizeCanvas.bind(this));
  }

  private initCanvas() {
    if (!this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.resizeCanvas();
    window.addEventListener('resize', this.resizeCanvas.bind(this));

    // Init vehicles
    this.trucks = [
      { x: 100, y: 10, speed: 0.5, type: 'truck', color: '#4f46e5' },
      { x: 300, y: 25, speed: 0.35, type: 'van', color: '#6366f1' },
      { x: 500, y: 5, speed: 0.6, type: 'truck', color: '#334155' }
    ];
    
    // Init planes
    this.planes = [
      { x: 800, y: 50, speed: 0.75, altitude: 0 }
    ];
    // Init ships (same speed to prevent overlaps, varying scales)
    this.ships = [
      { x: 300, speed: 0.15, scale: 1.0 },
      { x: 800, speed: 0.15, scale: 0.75 },
      { x: 1300, speed: 0.15, scale: 1.2 }
    ];
    
    // Init forklifts
    this.forklifts = [
      { x: 600, y: 0, speed: 0.2, direction: 1 }
    ];

    this.startAnimation();
  }

  private resizeCanvas() {
    if (!this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }
  }

  onVisualMouseMove(event: MouseEvent) {
    if (!this.canvasRef) return;
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    this.targetMouseX = event.clientX - rect.left;
    this.mouseY = event.clientY - rect.top;
  }

  onVisualMouseLeave() {
    this.targetMouseX = this.canvasRef?.nativeElement.width! / 2 || 0;
  }

  private startAnimation() {
    this.cleanupCanvas();

    const animate = () => {
      this.time += 0.01;

      const canvas = this.canvasRef?.nativeElement;
      if (!canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      this.ctx.clearRect(0, 0, w, h);

      // --- SKY ---
      this.ctx.fillStyle = '#e2e8f0'; // light sky
      this.ctx.fillRect(0, 0, w, h * 0.4);

      const sunX = w * 0.8;
      this.ctx.beginPath();
      this.ctx.arc(sunX, h * 0.15, 40, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255, 230, 0, 0.6)';
      this.ctx.fill();

      // --- PLANES ---
      this.planes.forEach(p => {
        p.x -= p.speed;
        if (p.x < -100) p.x = w + 100;
        const py = p.y + Math.sin(this.time * 2) * 10;
        
        this.ctx.fillStyle = '#ffffff';
        // body
        this.ctx.beginPath();
        this.ctx.ellipse(p.x, py, 30, 8, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Logo Text
        this.ctx.fillStyle = '#1e293b';
        this.ctx.font = 'bold 4.5px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.brandName, p.x, py + 1.5);
        this.ctx.textAlign = 'left';
        
        // wings
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + 10, py);
        this.ctx.lineTo(p.x - 10, py - 20);
        this.ctx.lineTo(p.x - 15, py - 20);
        this.ctx.lineTo(p.x - 5, py);
        this.ctx.fill();
        // tail
        this.ctx.beginPath();
        this.ctx.moveTo(p.x + 25, py);
        this.ctx.lineTo(p.x + 35, py - 15);
        this.ctx.lineTo(p.x + 30, py);
        this.ctx.fill();
      });

      // --- MOUNTAINS (Background Parallax) ---
      const drawMountain = (x: number, y: number, mw: number, mh: number, c1: string, c2: string) => {
        // Main body
        this.ctx.fillStyle = c1;
        this.ctx.beginPath();
        this.ctx.moveTo(x - mw/2, y);
        this.ctx.lineTo(x, y - mh);
        this.ctx.lineTo(x + mw/2, y);
        this.ctx.fill();
        
        // Shadow side
        this.ctx.fillStyle = c2;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - mh);
        this.ctx.lineTo(x + mw/2, y);
        this.ctx.lineTo(x, y);
        this.ctx.fill();
        
        // Snowy peak
        this.ctx.fillStyle = '#ffffff';
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - mh);
        this.ctx.lineTo(x - mw/6, y - mh + mh/3);
        this.ctx.lineTo(x - mw/12, y - mh + mh/4);
        this.ctx.lineTo(x, y - mh + mh/2.5);
        this.ctx.lineTo(x + mw/12, y - mh + mh/3.5);
        this.ctx.lineTo(x + mw/6, y - mh + mh/3);
        this.ctx.fill();
      };
      
      drawMountain(w * 0.15, h * 0.4, 240, h * 0.25, '#15803d', '#166534');
      drawMountain(w * 0.3, h * 0.4, 300, h * 0.3, '#16a34a', '#15803d');
      drawMountain(w * 0.6, h * 0.4, 360, h * 0.22, '#22c55e', '#16a34a');

      // --- SEA (Midground) ---
      const seaY = h * 0.4;
      const seaH = h * 0.2;
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.fillRect(0, seaY, w, seaH);
      
      // Waves (static)
      this.ctx.fillStyle = 'rgba(255,255,255,0.2)';
      for(let i=0; i<w; i+=40) {
        this.ctx.fillRect(i, seaY + 20, 20, 2);
        this.ctx.fillRect(i + 20, seaY + 40, 15, 2);
      }

      // --- SHIPS ---
      this.ships.forEach(s => {
        s.x -= s.speed;
        if (s.x < -200) {
          const maxX = Math.max(...this.ships.map(ship => ship.x));
          s.x = Math.max(maxX + 500, w + 200);
        }
        const sy = seaY + 30 + Math.sin(this.time * 3) * 2;
        
        this.ctx.save();
        this.ctx.translate(s.x, sy);
        this.ctx.scale(s.scale, s.scale);
        
        // Hull
        this.ctx.fillStyle = '#1e293b';
        this.ctx.beginPath();
        this.ctx.moveTo(-40, 0);
        this.ctx.lineTo(60, 0);
        this.ctx.lineTo(50, 20);
        this.ctx.lineTo(-30, 20);
        this.ctx.fill();
        
        // Logo Text
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 6.5px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.brandName, 0, 13);
        this.ctx.textAlign = 'left';
        
        // Containers
        this.ctx.fillStyle = '#ef4444';
        this.ctx.fillRect(-20, -15, 20, 15);
        this.ctx.fillStyle = '#3b82f6';
        this.ctx.fillRect(0, -15, 20, 15);
        this.ctx.fillStyle = '#eab308';
        this.ctx.fillRect(20, -15, 20, 15);
        // Bridge
        this.ctx.fillStyle = '#94a3b8';
        this.ctx.fillRect(40, -25, 15, 25);
        
        this.ctx.restore();
      });

      // --- WAREHOUSE (Foreground right) ---
      const landY = h * 0.6;
      const whX = w * 0.7;
      const whW = 140;
      const whH = 90;
      
      // Main body
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(whX, landY - whH, whW, whH);
      
      // Roof
      this.ctx.fillStyle = '#334155';
      this.ctx.beginPath();
      this.ctx.moveTo(whX - 15, landY - whH);
      this.ctx.lineTo(whX + whW / 2, landY - whH - 35);
      this.ctx.lineTo(whX + whW + 15, landY - whH);
      this.ctx.fill();
      
      // Roof trim / overhang
      this.ctx.strokeStyle = '#475569';
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.moveTo(whX - 15, landY - whH);
      this.ctx.lineTo(whX + whW / 2, landY - whH - 35);
      this.ctx.lineTo(whX + whW + 15, landY - whH);
      this.ctx.stroke();

      // Loading bay (door frame)
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.fillRect(whX + 45, landY - 55, 50, 55);

      // Warehouse door (inner)
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(whX + 50, landY - 50, 40, 50);

      // Windows
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillRect(whX + 15, landY - 60, 20, 20);
      this.ctx.fillRect(whX + 105, landY - 60, 20, 20);
      
      // Lines on the door
      this.ctx.fillStyle = '#334155';
      for(let i = landY - 45; i < landY; i+=5) {
        this.ctx.fillRect(whX + 50, i, 40, 1.5);
      }

      // Warehouse Text
      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = 'bold 9px Arial';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(this.brandName, whX + whW / 2, landY - 70);
      this.ctx.textAlign = 'left';

      // --- FORKLIFTS ---
      this.forklifts.forEach(f => {
        f.x += (f.speed * f.direction);
        if (f.x > whX + 120) f.direction = -1;
        if (f.x < whX - 50) f.direction = 1;
        
        const fy = landY - 15;
        this.ctx.fillStyle = '#eab308';
        this.ctx.fillRect(f.x, fy, 20, 15);
        this.ctx.fillStyle = '#1e293b';
        this.ctx.beginPath(); this.ctx.arc(f.x + 4, fy + 15, 4, 0, Math.PI*2); this.ctx.fill();
        this.ctx.beginPath(); this.ctx.arc(f.x + 16, fy + 15, 4, 0, Math.PI*2); this.ctx.fill();
        // Forks
        this.ctx.fillStyle = '#94a3b8';
        if (f.direction === 1) {
          this.ctx.fillRect(f.x + 20, fy + 5, 2, 10);
          this.ctx.fillRect(f.x + 20, fy + 13, 8, 2);
        } else {
          this.ctx.fillRect(f.x - 2, fy + 5, 2, 10);
          this.ctx.fillRect(f.x - 8, fy + 13, 8, 2);
        }
      });

      // --- ROAD (Foreground) ---
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(0, landY, w, h - landY);

      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      for (let i = 0; i < w + 200; i += 80) {
        this.ctx.fillRect(i, landY + (h - landY) / 2 - 2, 40, 4);
      }

      // --- TRUCKS ---
      this.trucks.forEach(v => {
        v.x -= v.speed;
        if (v.x < -150) v.x = w + 100;

        let drawY = landY + (h - landY) * 0.2 + v.y;
        this.ctx.fillStyle = v.color;

        if (v.type === 'truck') {
          this.ctx.fillRect(v.x, drawY - 35, 25, 35);
          this.ctx.fillStyle = '#e2e8f0';
          this.ctx.fillRect(v.x + 5, drawY - 30, 15, 15);
          this.ctx.fillStyle = v.color;
          this.ctx.fillRect(v.x + 27, drawY - 55, 70, 55);
          
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = 'bold 10px Arial';
          this.ctx.textAlign = 'center';
          this.ctx.fillText(this.brandName, v.x + 62, drawY - 26);
          this.ctx.textAlign = 'left';
          
          this.ctx.fillStyle = '#0f172a';
          this.ctx.beginPath(); this.ctx.arc(v.x + 12, drawY, 10, 0, Math.PI * 2); this.ctx.fill();
          this.ctx.beginPath(); this.ctx.arc(v.x + 45, drawY, 10, 0, Math.PI * 2); this.ctx.fill();
          this.ctx.beginPath(); this.ctx.arc(v.x + 80, drawY, 10, 0, Math.PI * 2); this.ctx.fill();
        } else {
          this.ctx.fillRect(v.x, drawY - 30, 60, 30);
          this.ctx.fillStyle = '#e2e8f0';
          this.ctx.fillRect(v.x + 5, drawY - 25, 15, 15);
          
          this.ctx.fillStyle = '#ffffff';
          this.ctx.font = 'bold 6px Arial';
          this.ctx.textAlign = 'center';
          this.ctx.fillText(this.brandName, v.x + 40, drawY - 12);
          this.ctx.textAlign = 'left';
          
          this.ctx.fillStyle = '#0f172a';
          this.ctx.beginPath(); this.ctx.arc(v.x + 15, drawY, 8, 0, Math.PI * 2); this.ctx.fill();
          this.ctx.beginPath(); this.ctx.arc(v.x + 45, drawY, 8, 0, Math.PI * 2); this.ctx.fill();
        }
      });

      this.animationFrameId = requestAnimationFrame(animate);
    };
    animate();
  }

  private cleanupCanvas() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }
}
