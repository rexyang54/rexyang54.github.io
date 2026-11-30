---
title: 혼합 정밀도 학습과 loss scaling
slug: mixed-precision-training
description: 16비트로 학습할 때 gradient와 업데이트가 비트 수준에서 사라지는 두 가지 경로를 확인하고, FP32 master weight와 loss scaling이 이를 막는 원리를 정리한다.
date: 2026-12-01
category: D4
chapter: 학습 메모리와 정밀도
unit: "1.4"
tags: [혼합 정밀도, loss scaling, FP16, BF16, master weight]
draft: false
---

## 학습 한 스텝의 수치 흐름

가장 단순한 모델 $y = w \cdot x$로 학습 한 스텝을 따라가면 다음과 같다.

| 단계 | 내용 | 예시 |
|---|---|---|
| 가중치 | 학습으로 조정되는 값 | $w = 0.5$ |
| 순전파 | 입력으로 출력을 계산 | $x = 2$이면 $y = 1$ |
| loss | 정답과의 차이를 숫자 하나로 표현 | 정답 $t=2$, $L = (y-t)^2 = 1$ |
| 역전파 | loss에 대한 가중치의 기울기 계산 | $g = \partial L/\partial w = 2(y-t)x = -4$ |
| 업데이트 | 기울기 반대 방향으로 이동 | $w \leftarrow w - \eta g = 0.5 - 0.01 \times (-4) = 0.54$ |

$\eta$는 학습률로, 한 번에 움직이는 보폭이다. 역전파는 출력에서 입력 방향으로 기울기를 곱해 나가는 연쇄법칙 계산이다. 이 성질이 뒤의 loss scaling을 가능하게 한다.

실제 모델에서는 이 값들이 수십억 개이며 모두 부동소수점 비트로 저장된다. 따라서 [FP16과 BF16](/posts/fp16-vs-bf16/)에서 본 범위와 정밀도의 한계가 학습 과정에 그대로 나타난다.

## 16비트 학습에서 값이 사라지는 두 경로

첫째는 gradient 소실이다. 이는 범위의 문제이다. 실제 gradient 중 상당수는 $10^{-6}$에서 $10^{-8}$ 수준이다. FP16의 가장 작은 subnormal은 $2^{-24} \approx 6 \times 10^{-8}$이므로 $10^{-8}$은 underflow되어 0이 된다. 0인 gradient는 해당 가중치를 전혀 움직이지 못한다.

둘째는 업데이트 소실이다. 이는 정밀도의 문제이다. 가중치가 1.0이고 업데이트량이 0.001이면 결과는 1.001이어야 한다. 그러나 BF16의 machine epsilon은 $2^{-7} \approx 0.0078$이므로 1.001은 가장 가까운 표현 가능 값인 1.0으로 반올림된다. FP16도 epsilon이 $2^{-10} \approx 0.00098$이므로 0.0004 정도의 업데이트는 같은 이유로 사라진다. 매 스텝의 작은 업데이트가 반올림으로 버려지면, 수많은 스텝에 걸쳐 누적되어야 할 학습이 일어나지 않는다.

## FP32 master weight

업데이트 소실은 가중치의 FP32 사본을 따로 유지하여 해결한다. 이를 master weight라 한다.

1. FP32 master weight를 16비트로 변환하여 순전파와 역전파에 쓴다.
2. 계산된 16비트 gradient를 FP32로 변환한다.
3. 업데이트는 FP32 master weight에 적용한다.

FP32의 epsilon은 $2^{-23} \approx 1.2 \times 10^{-7}$이므로 0.001 수준의 업데이트도 보존된다. 무거운 행렬 연산은 16비트로 빠르게 하고, 작은 변화가 누적되는 저장소만 FP32로 두는 것이 혼합 정밀도의 핵심 구조이다. 대가로 가중치당 FP32 사본 4바이트가 추가로 든다.

## loss scaling의 원리

gradient 소실은 형식 안에서 해결할 수 없다. subnormal이 이미 hidden bit를 0으로 바꿔 최대한 아래까지 내려간 상태이기 때문이다. 따라서 형식이 아니라 값을 옮긴다.

역전파는 곱셈의 연쇄이므로 loss에 상수 $S$를 곱하면 모든 gradient가 똑같이 $S$배가 된다.

$$
\frac{\partial (S \cdot L)}{\partial w} = S \cdot \frac{\partial L}{\partial w}
$$

$10^{-8}$인 gradient에 $S = 1024$를 적용하면 약 $1.0 \times 10^{-5}$가 되어 FP16에서 살아남는다. 다만 이 값은 가장 작은 일반 수 $6.1 \times 10^{-5}$보다 작아 아직 subnormal 구간에 있고, 유효숫자가 줄어든 상태이다. $S = 2^{16}$을 쓰면 약 $6.6 \times 10^{-4}$로 일반 수 구간에 들어간다. 실제 구현이 큰 배율에서 출발하는 이유이다.

## 되돌리기는 FP32에서

부풀린 gradient로 그대로 업데이트하면 보폭도 $S$배가 되므로, 업데이트 직전에 $S$로 나누어 원래 크기로 되돌려야 한다. 이를 unscale이라 한다.

이 나눗셈은 반드시 FP32로 변환한 뒤에 해야 한다. FP16 상태에서 $S$로 나누면 값이 다시 $10^{-8}$으로 돌아가며 underflow된다. 순서는 다음과 같다.

1. loss에 $S$를 곱하고 FP16으로 역전파한다.
2. gradient를 FP32로 변환한다.
3. FP32에서 $S$로 나눈다.
4. FP32 master weight를 업데이트한다.

## 동적 loss scaling

$S$가 너무 크면 반대 문제가 생긴다. 원래 큰 gradient가 FP16 최댓값 65504를 넘어 Inf가 된다. 적절한 $S$는 모델과 학습 단계마다 달라지므로 실제 구현은 배율을 자동으로 조절한다.

- gradient에 Inf나 NaN이 하나라도 있으면 그 스텝의 업데이트를 건너뛰고 $S$를 절반으로 줄인다.
- 일정 횟수 동안 문제가 없으면 $S$를 두 배로 키운다.

PyTorch의 `GradScaler`는 기본값으로 $S = 2^{16}$에서 시작하여, overflow 시 0.5배, 2000스텝 연속 정상이면 2배로 조절한다.

## BF16에서 loss scaling이 필요 없는 이유

BF16은 지수 8비트로 FP32와 표현 범위가 같다. 가장 작은 일반 수가 약 $1.2 \times 10^{-38}$이므로 $10^{-8}$ 수준의 gradient는 underflow되지 않는다. 따라서 범위 문제인 gradient 소실은 BF16에서 대부분 사라지고 loss scaling이 필요 없다.

반면 정밀도 문제인 업데이트 소실은 BF16에서 오히려 더 심하다. epsilon이 FP16보다 8배 크기 때문이다. 그래서 BF16 학습에서도 FP32 master weight와 FP32 optimizer state는 유지한다.

| 문제 | 원인 | FP16 학습 | BF16 학습 |
|---|---|---|---|
| gradient 소실 | 범위 부족 | loss scaling 필요 | 대부분 불필요 |
| 업데이트 소실 | 정밀도 부족 | FP32 master weight | FP32 master weight |

## 코드로 확인

```python
import numpy as np
h = np.float16

g = 1e-8
print(h(g))                    # 0.0         underflow
print(h(g * 1024))             # 1.025e-05   subnormal 구간에서 생존
print(h(g * 65536))            # 0.000655    일반 수 구간

scaled = h(g * 65536)
print(h(scaled / h(65536)))    # 0.0         FP16에서 되돌리면 다시 소실
print(np.float32(scaled) / 65536)  # 9.997e-09  FP32에서 되돌리면 보존

print(h(1.0) + h(0.0004))      # 1.0         업데이트 소실
print(np.float32(1.0) + np.float32(0.0004))  # 1.0004
```

## 핵심 정리

- 16비트 학습에서는 범위 부족으로 gradient가, 정밀도 부족으로 업데이트가 사라진다.
- 업데이트 소실은 FP32 master weight에 업데이트를 적용하여 막는다.
- gradient 소실은 역전파의 선형성을 이용해 loss에 $S$를 곱하여 값을 표현 가능 범위로 옮겨 막는다.
- unscale은 반드시 FP32로 변환한 뒤 수행한다.
- $S$는 overflow 여부에 따라 동적으로 조절한다.
- BF16은 범위가 FP32와 같아 loss scaling이 대부분 불필요하지만, master weight는 여전히 필요하다.

## 면접에서 확인하는 질문

- loss에 상수를 곱해도 학습 결과가 달라지지 않는 이유는 무엇인가.
- unscale을 FP16에서 하면 어떤 문제가 생기는가.
- loss scaling 배율이 너무 크면 어떤 일이 일어나며, 구현은 이를 어떻게 처리하는가.
- BF16 학습에서도 FP32 master weight가 필요한 이유는 무엇인가.
