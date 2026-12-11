def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_todo(client):
    response = client.post(
        "/todos",
        json={"title": "Belajar FastAPI", "description": "Buat CRUD"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["title"] == "Belajar FastAPI"
    assert body["description"] == "Buat CRUD"
    assert body["completed"] is False
    assert body["created_at"]
    assert body["updated_at"]


def test_create_todo_without_description(client):
    response = client.post("/todos", json={"title": "Tanpa deskripsi"})
    assert response.status_code == 201
    assert response.json()["description"] is None


def test_create_todo_validation(client):
    for payload in (
        {"title": ""},
        {"title": "x" * 201},
        {"title": "Valid", "description": "x" * 1001},
        {},
    ):
        response = client.post("/todos", json=payload)
        assert response.status_code == 422, payload


def test_list_todos_pagination(client):
    for i in range(3):
        client.post("/todos", json={"title": f"Todo {i}"})

    response = client.get("/todos", params={"limit": 2, "offset": 0})
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["limit"] == 2
    assert body["offset"] == 0
    assert len(body["items"]) == 2


def test_list_todos_filter_completed(client):
    client.post("/todos", json={"title": "Selesai"})
    client.post("/todos", json={"title": "Belum"})
    todo_id = client.get("/todos").json()["items"][0]["id"]
    client.patch(f"/todos/{todo_id}", json={"completed": True})

    response = client.get("/todos", params={"completed": True})
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["id"] == todo_id


def test_list_todos_search(client):
    client.post("/todos", json={"title": "Belajar Python"})
    client.post("/todos", json={"title": "Belajar FastAPI"})
    client.post("/todos", json={"title": "Olahraga"})

    response = client.get("/todos", params={"search": "fastapi"})
    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["items"][0]["title"] == "Belajar FastAPI"


def test_get_todo_detail(client, created_todo):
    response = client.get(f"/todos/{created_todo['id']}")
    assert response.status_code == 200
    assert response.json()["title"] == created_todo["title"]


def test_get_todo_not_found(client):
    response = client.get("/todos/9999")
    assert response.status_code == 404


def test_patch_todo_partial(client, created_todo):
    response = client.patch(
        f"/todos/{created_todo['id']}",
        json={"completed": True},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["completed"] is True
    assert body["title"] == created_todo["title"]
    assert body["description"] == created_todo["description"]


def test_patch_todo_clear_description(client, created_todo):
    response = client.patch(
        f"/todos/{created_todo['id']}",
        json={"description": None},
    )
    assert response.status_code == 200
    assert response.json()["description"] is None


def test_patch_todo_validation(client, created_todo):
    response = client.patch(f"/todos/{created_todo['id']}", json={"title": ""})
    assert response.status_code == 422


def test_patch_todo_not_found(client):
    response = client.patch("/todos/9999", json={"completed": True})
    assert response.status_code == 404


def test_delete_todo(client, created_todo):
    response = client.delete(f"/todos/{created_todo['id']}")
    assert response.status_code == 204
    assert response.content == b""

    assert client.get(f"/todos/{created_todo['id']}").status_code == 404


def test_delete_todo_not_found(client):
    response = client.delete("/todos/9999")
    assert response.status_code == 404
