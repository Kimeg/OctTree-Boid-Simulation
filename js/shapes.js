const TWO_PI = Math.PI * 2;

function fillPolygon(ctx, ...points) {
  ctx.beginPath();
  points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.closePath();
  ctx.fill();
}

export function drawBoidShape(ctx, boid, projected, speed, shape, flapTime, projectFn) {
  const { x: screenX, y: screenY, scale } = projected;

  const dirX = boid.vx / speed;
  const dirY = boid.vy / speed;
  const dirZ = boid.vz / speed;

  if (shape === 'dot') {
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(screenX, screenY, Math.max(1.2, scale * 1.8), 0, TWO_PI);
    ctx.fill();
    return;
  }

  if (shape === 'line') {
    const tail = projectFn(boid.x - dirX * 7, boid.y - dirY * 7, boid.z - dirZ * 7);
    ctx.lineWidth = Math.max(1, scale * 0.036);
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(screenX, screenY);
    ctx.stroke();
    return;
  }

  // Construct orthonormal local basis (forward, right, up)
  let sideX = -dirZ;
  let sideZ = dirX;
  const sideLen = Math.hypot(sideX, sideZ);

  if (sideLen < 1e-3) {
    sideX = 1;
    sideZ = 0;
  } else {
    sideX /= sideLen;
    sideZ /= sideLen;
  }

  const upX = -sideZ * dirY;
  const upY = sideZ * dirX - sideX * dirZ;
  const upZ = sideX * dirY;

  const localToScreen = (forward, side, up) =>
    projectFn(
      boid.x + dirX * forward + sideX * side + upX * up,
      boid.y + dirY * forward + upY * up,
      boid.z + dirZ * forward + sideZ * side + upZ * up
    );

  ctx.fillStyle = ctx.strokeStyle;

  if (shape === 'arrow') {
    fillPolygon(
      ctx,
      localToScreen(5, 0, 0),
      localToScreen(-5, 3, 0),
      localToScreen(-3, 0, 0),
      localToScreen(-5, -3, 0)
    );
  } else if (shape === 'cone') {
    const tip = localToScreen(5, 0, 0);
    const baseA = localToScreen(-4, 2.6, 0);
    const baseB = localToScreen(-4, -1.3, 2.25);
    const baseC = localToScreen(-4, -1.3, -2.25);
    const baseAlpha = ctx.globalAlpha;

    ctx.globalAlpha = baseAlpha * 0.55;
    fillPolygon(ctx, tip, baseA, baseB);
    ctx.globalAlpha = baseAlpha * 0.8;
    fillPolygon(ctx, tip, baseB, baseC);
    ctx.globalAlpha = baseAlpha;
    fillPolygon(ctx, tip, baseC, baseA);
  } else if (shape === 'bird') {
    const flapOffset = Math.sin(flapTime + boid.wingPhase) * 4;
    const center = localToScreen(1, 0, 0);
    const head = localToScreen(4, 0, 0);
    const tail = localToScreen(-4, 0, 0);
    const leftWing = localToScreen(-3, 6, flapOffset);
    const rightWing = localToScreen(-3, -6, flapOffset);

    ctx.lineWidth = Math.max(1, scale * 0.03);
    ctx.beginPath();
    ctx.moveTo(leftWing.x, leftWing.y);
    ctx.lineTo(center.x, center.y);
    ctx.lineTo(rightWing.x, rightWing.y);
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(head.x, head.y);
    ctx.stroke();
  }
}
