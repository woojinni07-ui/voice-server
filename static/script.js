// 현재 화면에 표시 중인 택시 호출 ID를 저장합니다.
let currentRequestId = null;
let isWorking = false;

// 기사의 출근 버튼 클릭 시 동작하는 함수입니다.
function startWork() {
    isWorking = true;
    // 1. '출근 전 화면'을 숨깁니다.
    document.getElementById("screen-off").classList.add("hidden");

    // 2. '콜 대기 중 화면'을 보여줍니다.
    document.getElementById("screen-waiting").classList.remove("hidden");

    // 3. '콜 수신 화면'은 일단 숨깁니다.
    document.getElementById("screen-request").classList.add("hidden");

    // 4. 상단 뱃지를 '운행 중'으로 변경합니다.
    const badge = document.getElementById("duty-badge");
    badge.innerText = "운행 중";
    badge.classList.remove("badge-off");
    badge.classList.add("badge-on");

    // 5. 서버에서 택시 호출 목록을 가져옵니다.
    loadRequest();
}

// Flask 서버로부터 택시 호출 목록을 가져오는 함수입니다.
function loadRequest() {
    if (!isWorking) {
        return;
    }

    if (currentRequestId !== null) {
        return;
    }

    fetch("/taxi/requests")
        .then(response => response.json())
        .then(data => {
            if (!data.success || data.taxi_requests.length === 0) {
                console.log("현재 택시 호출이 없습니다.");
                showWaiting();
                return;
            }

            // REQUESTED 상태인 호출만 찾습니다.
            const requestedCall = data.taxi_requests.find(
                taxi => taxi.status === "REQUESTED"
            );

            if (!requestedCall) {
                console.log("대기 중인 호출이 없습니다.");
                showWaiting();
                return;
            }

            // 현재 처리할 호출 ID 저장
            currentRequestId = requestedCall.id;

            // 출발지와 목적지를 화면에 표시
            document.getElementById("start").innerText = requestedCall.origin;
            document.getElementById("destination").innerText = requestedCall.destination;

            // 대기 화면 숨기고 호출 카드 표시
            document.getElementById("screen-waiting").classList.add("hidden");
            document.getElementById("screen-request").classList.remove("hidden");

            // 상태 메시지 초기화
            const msgElement = document.getElementById("status-message");
            msgElement.innerText = "";
            msgElement.classList.add("hidden");

            // 버튼 다시 활성화
            enableButtons();
        })
        .catch(error => {
            console.error("콜 정보 수신 오류:", error);
            showWaiting();
        });
}

// 대기 화면으로 전환하는 함수입니다.
function showWaiting() {
    document.getElementById("screen-waiting").classList.remove("hidden");
    document.getElementById("screen-request").classList.add("hidden");
}

// 기사가 '수락' 버튼을 클릭했을 때 작동하는 함수입니다.
function acceptRide() {
    if (currentRequestId === null) {
        console.error("처리할 호출 ID가 없습니다.");
        return;
    }

    const msgElement = document.getElementById("status-message");

    msgElement.innerText = "요청을 수락했습니다.";
    msgElement.style.color = "#15803D";
    msgElement.style.backgroundColor = "#DCFCE7";
    msgElement.classList.remove("hidden");

    disableButtons();

    fetch(`/taxi/respond/${currentRequestId}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "ACCEPTED"
        })
    })
    .then(response => response.json())
    .then(data => {
        console.log("수락 정보 전송 성공:", data);
    })
    .catch(error => {
        console.error("수락 전송 오류:", error);
    });
}

// 기사가 '거절' 버튼을 클릭했을 때 작동하는 함수입니다.
function rejectRide() {
    if (currentRequestId === null) {
        console.error("처리할 호출 ID가 없습니다.");
        return;
    }

    const msgElement = document.getElementById("status-message");

    msgElement.innerText = "요청을 거절했습니다.";
    msgElement.style.color = "#B91C1C";
    msgElement.style.backgroundColor = "#FEE2E2";
    msgElement.classList.remove("hidden");

    disableButtons();

    fetch(`/taxi/respond/${currentRequestId}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "REJECTED"
        })
    })
    .then(response => response.json())
    .then(data => {
        console.log("거절 정보 전송 성공:", data);

        // 거절 후 1.5초 뒤 다시 대기 화면으로 돌아가고 다음 호출을 확인합니다.
        setTimeout(() => {
            currentRequestId = null;
            showWaiting();
            loadRequest();
        }, 1500);
    })
    .catch(error => {
        console.error("거절 전송 오류:", error);
    });
}

// 버튼을 중복해서 누르지 못하도록 막아주는 함수입니다.
function disableButtons() {
    const buttons = document.querySelectorAll("#action-buttons button");
    buttons.forEach(button => {
        button.disabled = true;
    });
}

// 수락/거절 버튼을 다시 누를 수 있게 만드는 함수입니다.
function enableButtons() {
    const buttons = document.querySelectorAll("#action-buttons button");
    buttons.forEach(button => {
        button.disabled = false;
    });
}

//출근 상태일 때 2초마다 자동으로 새 콜을 확인
setInterval(loadRequest, 2000);