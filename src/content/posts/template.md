---
title: 글 작성 템플릿
description: 새 글을 쓸 때 복사해서 쓰는 템플릿이다. draft가 true인 동안은 사이트에 노출되지 않는다.
date: 2026-11-30
area: D1
order: 0
tags: [template]
draft: true
---

## 정의

frontmatter의 `area`에는 A1부터 E3까지의 영역 ID 중 하나를 적는다. `order`는 영역 페이지에서 글이 나열되는 순서다.

## 수식

인라인 수식은 $x = (-1)^s \times 2^{e-127} \times 1.m$ 처럼 쓴다.

블록 수식은 다음과 같다.

$$
\text{AI} = \frac{\text{FLOPs}}{\text{Bytes}}
$$

## 코드

```python
import struct

def fp32_bits(x: float) -> str:
    (u,) = struct.unpack('>I', struct.pack('>f', x))
    b = f'{u:032b}'
    return f'{b[0]} {b[1:9]} {b[9:]}'

print(fp32_bits(1.0))  # 0 01111111 00000000000000000000000
```

## 표

| 포맷 | 부호 | 지수 | 가수 |
|---|---|---|---|
| FP32 | 1 | 8 | 23 |
| BF16 | 1 | 8 | 7 |
| FP16 | 1 | 5 | 10 |
