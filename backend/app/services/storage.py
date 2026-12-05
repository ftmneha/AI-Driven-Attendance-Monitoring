str(local_path),
        folder=f"attendance/{centre_id}",
        type="authenticated",  # not reachable without a signed URL
        resource_type="image",
        unique_filename=True,
        overwrite=False,
    )
    return f"{CLOUD_PREFIX}{result['public_id']}"


def fetch_cloudinary_image(cloud_ref: str) -> tuple[bytes, str]:
    """Download a private Cloudinary image using a short-lived signed URL."""
    import cloudinary.utils
    import httpx

    public_id = cloud_ref[len(CLOUD_PREFIX):]
    url, _ = cloudinary.utils.cloudinary_url(
        public_id, type="authenticated", resource_type="image", sign_url=True
    )
    response = httpx.get(url, timeout=20.0)
    if response.status_code != 200:
        raise FileNotFoundError(f"Cloudinary returned {response.status_code}")
    content_type = response.headers.get("content-type", "image/jpeg")
    return response.content, content_type


def delete_image(file_path: str | Path) -> None:
    """Delete a saved image (local file or Cloudinary asset) if it exists."""
    if is_cloud_ref(file_path):
        import cloudinary.uploader

        public_id = str(file_path)[len(CLOUD_PREFIX):]
        cloudinary.uploader.destroy(
            public_id, type="authenticated", resource_type="image"
        )
        return
    Path(file_path).unlink(missing_ok=True)


def content_type_for_path(file_path: str | Path) -> str:
    """Return HTTP media type matching the stored file extension."""
    suffix = Path(file_path).suffix.lower()
    if suffix == ".png":
        return "image/png"
    return "image/jpeg"
