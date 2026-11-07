import { canvasFonts, canvasTheme } from "@/features/tabletop/stage/canvasTheme";

const rooms = [
  { name: "Salão", x: 110, y: 140, width: 480, height: 320 },
  { name: "Biblioteca", x: 590, y: 140, width: 400, height: 230 },
  { name: "Capela", x: 110, y: 460, width: 320, height: 400 },
  { name: "Cozinha", x: 430, y: 460, width: 560, height: 400 },
  { name: "Ala leste", x: 990, y: 140, width: 500, height: 720 },
];

export function MansionPlan() {
  return (
    <g aria-hidden="true">
      <g fill="none" stroke={canvasTheme.plan} strokeWidth={5} opacity={0.55}>
        {rooms.map((room) => (
          <rect key={room.name} x={room.x} y={room.y} width={room.width} height={room.height} />
        ))}
      </g>
      <g fill="none" stroke={canvasTheme.plan} strokeWidth={3} opacity={0.3}>
        <path d="M480 560h120M480 620h120M480 680h120M480 740h120" />
        <rect x={700} y={540} width={180} height={100} />
        <circle cx={270} cy={640} r={56} />
        <path d="M610 170v170M650 170v170M930 170v170M960 170v170" />
        <path d="M1060 720h120M1060 750h120M1060 780h120M1060 810h120" />
        <rect x={180} y={200} width={160} height={90} />
      </g>
      <g
        fill={canvasTheme.plan}
        opacity={0.6}
        fontFamily={canvasFonts.type}
        fontSize={24}
        fontWeight={700}
        letterSpacing={2}
      >
        {rooms.map((room) => (
          <text key={room.name} x={room.x + 22} y={room.y + 40}>
            {room.name.toUpperCase()}
          </text>
        ))}
      </g>
    </g>
  );
}
