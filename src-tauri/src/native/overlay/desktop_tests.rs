use super::*;
use windows_sys::Win32::{
    Graphics::Gdi::{GetDC, GetPixel, ReleaseDC},
    UI::Input::KeyboardAndMouse::GetActiveWindow,
};

// Opt in on an interactive Windows desktop. Uses synthetic pixels and no clipboard.
#[test]
#[ignore = "briefly displays the native region selector"]
fn drag_resize_and_magnify_on_windows() {
    let _dpi = screen::PhysicalDpi::enter().unwrap();
    let display = screen::displays()
        .unwrap()
        .into_iter()
        .find(|d| d.primary)
        .unwrap();
    let width = display.bounds.width().min(1600);
    let height = display.bounds.height().min(900);
    assert!(width >= 640 && height >= 450);
    let bounds = Rect {
        right: display.bounds.left + width,
        bottom: display.bounds.top + height,
        ..display.bounds
    };
    let frame = Frame {
        bounds,
        displays: vec![screen::Display { bounds, ..display }],
        dib: Dib::new(width, height).unwrap(),
    };
    const ORIGINAL: u32 = 0x906030;
    const DIMMED: u32 = 0x362412;
    fill(frame.dib.dc(), frame.image_rect(), ORIGINAL, false);
    let mut samples = Vec::new();
    let mut pixels_correct = false;
    let x = width - 30;
    let y = height - 30;
    let selected = select(
        &frame,
        true,
        None,
        &AtomicBool::new(false),
        Instant::now(),
        |_| {
            let window = unsafe { GetActiveWindow() };
            if window.is_null() {
                unsafe { PostQuitMessage(0) };
                return;
            }
            let mouse = |message, x: i32, y: i32| unsafe {
                SendMessageW(window, message, 0, ((y << 16) | x) as LPARAM);
            };
            let magnify = || unsafe { SendMessageW(window, WM_KEYDOWN, b'M' as usize, 0) };
            let check = |points: &[(i32, i32, u32)]| unsafe {
                UpdateWindow(window);
                DwmFlush();
                let dc = GetDC(window);
                let matches = points
                    .iter()
                    .all(|&(x, y, color)| GetPixel(dc, x, y) == color);
                ReleaseDC(window, dc);
                matches
            };
            mouse(WM_LBUTTONDOWN, x, y);
            for step in (0..120).rev() {
                let started = Instant::now();
                mouse(WM_MOUSEMOVE, 20 + step, 100 + step);
                unsafe { UpdateWindow(window) };
                samples.push(started.elapsed());
            }
            pixels_correct = check(&[(24, 104, ORIGINAL), (18, 104, DIMMED), (20, 104, BORDER)]);
            mouse(WM_LBUTTONUP, 20, 100);
            mouse(WM_LBUTTONDOWN, x - 1, y - 1);
            mouse(WM_MOUSEMOVE, x - 51, y - 41);
            mouse(WM_LBUTTONUP, x - 51, y - 41);
            pixels_correct &= check(&[(x - 5, y - 5, DIMMED), (x - 52, y - 42, BORDER)]);
            mouse(WM_LBUTTONDOWN, 80, 150);
            mouse(WM_MOUSEMOVE, 90, 160);
            mouse(WM_LBUTTONUP, 90, 160);
            pixels_correct &= check(&[(24, 104, DIMMED), (34, 114, ORIGINAL)]);
            mouse(WM_MOUSEMOVE, 180, 180);
            magnify();
            pixels_correct &= check(&[(204, 204, BORDER)]);
            mouse(WM_MOUSEMOVE, 300, 180);
            pixels_correct &= check(&[(204, 204, ORIGINAL), (324, 204, BORDER)]);
            magnify();
            pixels_correct &= check(&[(324, 204, ORIGINAL)]);
            unsafe { SendMessageW(window, WM_KEYDOWN, usize::from(VK_RETURN), 0) };
        },
    )
    .unwrap();
    assert_eq!(
        selected,
        Some(Rect {
            left: 30,
            top: 110,
            right: x - 40,
            bottom: y - 30
        })
    );
    assert!(
        pixels_correct,
        "selection fill, previous edge, resize handle or magnifier pixel mismatch"
    );
    samples.sort_unstable();
    println!(
        "120 synthetic drag updates including synchronous WM_PAINT, p95 {:?}",
        samples[113]
    );
}
