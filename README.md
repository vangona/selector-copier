# Selector Copier

웹페이지에서 여러 값을 한 번에 복사할 수 있는 Chrome 확장 프로그램입니다.

## 주요 기능

### 1. 스키마 기반 배치 추출 (단축키)
- CSS 선택자와 필드 스키마를 사용하여 웹페이지에서 구조화된 데이터를 추출
- 설정한 단축키로 빠르게 데이터 복사
- 도메인별 설정 지원

### 2. 인터랙티브 추출 (팝업)
- 클릭으로 요소 선택 (Inspector 모드)
- 다양한 데이터 타입 지원 (text, HTML, attributes)
- 여러 출력 형식 지원 (Plain Text, JSON, CSV)

## 설치 방법

1. Chrome 브라우저에서 `chrome://extensions` 페이지를 엽니다
2. 우측 상단의 "개발자 모드"를 활성화합니다
3. "압축해제된 확장 프로그램을 로드합니다" 버튼을 클릭합니다
4. `selector-copier` 폴더를 선택합니다
5. 확장 프로그램이 설치됩니다

## 사용 방법

### 방법 1: 스키마 기반 배치 추출

#### 1단계: 설정 구성

1. 확장 프로그램 아이콘을 우클릭하고 "옵션"을 선택하거나, 팝업에서 "고급 설정" 링크를 클릭합니다
2. 옵션 페이지에서 다음을 설정합니다:

**컨테이너 선택자**
```
.product-card
```
각 데이터 아이템을 감싸는 루트 요소의 CSS 선택자입니다.

**필드 스키마**
```
title=.product-title|text
price=.price|text
url=a.link|attr:href
image=img|attr:src
```

각 줄은 `label=selector|mode` 형식입니다:
- `label`: 필드 이름 (헤더로 사용됨)
- `selector`: 컨테이너 내부의 CSS 선택자
- `mode`: 추출 방식
  - `text`: innerText 추출
  - `html`: outerHTML 추출
  - `attr:속성명`: 특정 속성 값 추출 (예: `attr:href`, `attr:src`)

**필드/레코드 구분자**
- 필드 구분자: `\t` (탭) - 기본값
- 레코드 구분자: `\n` (개행) - 기본값

**기타 옵션**
- 헤더 포함: 첫 줄에 필드 이름 출력 여부
- 도메인별 설정: 현재 도메인에만 적용되는 설정 사용 여부

3. "저장" 버튼을 클릭합니다

#### 2단계: 데이터 추출

1. 데이터를 추출하려는 웹페이지로 이동합니다
2. 단축키를 누릅니다:
   - Windows/Linux: `Ctrl + Shift + C`
   - Mac: `Command + Shift + C`

   단축키는 `chrome://extensions/shortcuts`에서 변경할 수 있습니다

3. 데이터가 클립보드에 복사되고, 페이지 우측 하단에 알림이 표시됩니다

#### 출력 예시

설정:
```
컨테이너: .product-card
스키마:
  title=.name|text
  price=.price|text
  link=a|attr:href
```

출력:
```
title	price	link
상품1	12000	https://example.com/1
상품2	8900	https://example.com/2
```

### 방법 2: 인터랙티브 추출 (팝업)

1. 확장 프로그램 아이콘을 클릭하여 팝업을 엽니다
2. CSS 선택자를 직접 입력하거나, 🎯 버튼을 눌러 페이지에서 요소를 클릭합니다
3. 데이터 타입을 선택합니다:
   - **Text**: 텍스트 내용
   - **HTML**: HTML 코드
   - **Attribute**: 특정 속성 (href, src, data-* 등)
4. 출력 형식을 선택합니다:
   - **Plain Text**: 줄바꿈으로 구분
   - **Tab Separated**: 탭으로 구분
   - **JSON Array**: JSON 배열 형식
   - **CSV**: 쉼표로 구분 (자동 이스케이프 처리)
5. "추출 & 복사" 버튼을 클릭합니다
6. 데이터가 클립보드에 복사되고 미리보기가 표시됩니다

## 사용 예시

### 전자상품 쇼핑몰

**HTML 구조:**
```html
<div class="product">
  <h2 class="product-name">노트북</h2>
  <span class="price">1,200,000원</span>
  <a href="/product/123" class="detail-link">상세보기</a>
  <img src="/images/product1.jpg" alt="상품 이미지">
</div>
```

**설정:**
```
컨테이너: .product

스키마:
name=.product-name|text
price=.price|text
url=.detail-link|attr:href
image=img|attr:src
```

**결과:**
```
name	price	url	image
노트북	1,200,000원	/product/123	/images/product1.jpg
```

### 뉴스 목록

**HTML 구조:**
```html
<article class="news-item">
  <h3 class="title">기사 제목</h3>
  <time datetime="2024-01-15">2024.01.15</time>
  <a href="/news/456">읽기</a>
</article>
```

**설정:**
```
컨테이너: .news-item

스키마:
title=.title|text
date=time|attr:datetime
link=a|attr:href
```

### 테이블 데이터

**HTML 구조:**
```html
<tr class="data-row">
  <td class="col-name">홍길동</td>
  <td class="col-age">30</td>
  <td class="col-email">hong@example.com</td>
</tr>
```

**설정:**
```
컨테이너: tr.data-row

스키마:
name=.col-name|text
age=.col-age|text
email=.col-email|text
```

## 고급 기능

### 도메인별 설정

"도메인별 설정 사용" 옵션을 활성화하면, 각 도메인마다 다른 설정을 저장할 수 있습니다.

예를 들어:
- `shopping.com`: 상품 정보 추출 설정
- `news.com`: 뉴스 기사 추출 설정
- 기타 사이트: 전역 설정 사용

### 이스케이프 시퀀스

구분자 입력 시 다음 이스케이프 시퀀스를 사용할 수 있습니다:
- `\t`: 탭
- `\n`: 개행
- `\r`: 캐리지 리턴
- `\\`: 백슬래시

### 데이터 정제

추출된 데이터에서 개행/탭 문자는 자동으로 공백으로 변환되어 출력이 깔끔하게 정리됩니다.

## 문제 해결

### Q: "컨테이너 선택자와 일치하는 요소가 없습니다" 오류가 발생합니다

**A:** 선택자가 올바른지 확인하세요. 개발자 도구(F12)의 콘솔에서 `document.querySelectorAll('선택자')`를 실행하여 요소가 선택되는지 확인할 수 있습니다.

### Q: 일부 필드가 비어있습니다

**A:** 필드 선택자가 컨테이너 내부에서 올바른 요소를 가리키는지 확인하세요. 요소가 없으면 빈 문자열이 반환됩니다.

### Q: 단축키가 작동하지 않습니다

**A:**
1. `chrome://extensions/shortcuts`에서 단축키가 설정되어 있는지 확인하세요
2. 다른 확장 프로그램과 단축키가 충돌하지 않는지 확인하세요
3. 일부 특수 페이지(chrome://, about: 등)에서는 확장 프로그램이 작동하지 않습니다

### Q: 복사가 되지 않습니다

**A:**
1. 브라우저가 클립보드 권한을 허용했는지 확인하세요
2. 확장 프로그램을 재설치해보세요

## 권한 설명

이 확장 프로그램이 요청하는 권한:
- **storage**: 설정을 저장하기 위해 필요합니다
- **activeTab**: 현재 탭의 내용을 읽기 위해 필요합니다
- **scripting**: 페이지에 스크립트를 주입하여 데이터를 추출하기 위해 필요합니다
- **clipboardWrite**: 추출한 데이터를 클립보드에 복사하기 위해 필요합니다

## 기술 스펙

- Manifest Version: 3
- 지원 브라우저: Chrome, Edge, Brave 등 Chromium 기반 브라우저
- 오프라인 작동: 완전 오프라인 지원 (외부 서버 의존 없음)

## 라이선스

MIT License

## 피드백 및 버그 리포트

이 확장 프로그램에 대한 피드백이나 버그 리포트가 있으시면 GitHub Issues를 통해 알려주세요.

## 업데이트 내역

### v1.0.0 (2024-01-15)
- 초기 릴리스
- 스키마 기반 배치 추출 기능
- 인터랙티브 추출 (팝업) 기능
- Inspector 모드
- 도메인별 설정 지원
- 다양한 출력 형식 (Plain Text, JSON, CSV)
