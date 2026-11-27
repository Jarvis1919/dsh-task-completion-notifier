[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$Title,

  [Parameter(Mandatory = $true)]
  [string]$Message,

  [string]$AppId = 'com.deepseek.dsh',

  [switch]$Silent,

  [ValidateRange(3, 120)]
  [int]$Duration = 15
)

$ErrorActionPreference = 'Stop'

# A lightweight desktop popup is used instead of the Windows notification
# center: system policies can silently suppress Toast banners even when Show()
# succeeds. AppId remains accepted for command-line compatibility.
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
Add-Type -AssemblyName System.Windows.Forms

if (-not $Silent) {
  [System.Media.SystemSounds]::Asterisk.Play()
}

$window = New-Object System.Windows.Window
$window.WindowStyle = [System.Windows.WindowStyle]::None
$window.AllowsTransparency = $true
$window.Background = [System.Windows.Media.Brushes]::Transparent
$window.ResizeMode = [System.Windows.ResizeMode]::NoResize
$window.Topmost = $true
$window.ShowInTaskbar = $false
$window.ShowActivated = $true
$window.Title = $Title
$window.Width = 400
$window.SizeToContent = [System.Windows.SizeToContent]::Height

$border = New-Object System.Windows.Controls.Border
$border.CornerRadius = [System.Windows.CornerRadius]::new(12)
$border.Padding = [System.Windows.Thickness]::new(18)
$border.MaxWidth = 400
$border.Background = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromRgb(23, 32, 51))
$border.BorderBrush = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromRgb(75, 85, 99))
$border.BorderThickness = [System.Windows.Thickness]::new(1)
$border.Effect = New-Object System.Windows.Media.Effects.DropShadowEffect -Property @{
  BlurRadius = 18
  ShadowDepth = 3
  Opacity = 0.35
}

$stack = New-Object System.Windows.Controls.StackPanel

$titleBlock = New-Object System.Windows.Controls.TextBlock -Property @{
  Text = $Title
  Foreground = [System.Windows.Media.Brushes]::White
  FontSize = 16
  FontWeight = [System.Windows.FontWeights]::SemiBold
  TextWrapping = [System.Windows.TextWrapping]::Wrap
  MaxWidth = 360
}
[void]$stack.Children.Add($titleBlock)

$messageBlock = New-Object System.Windows.Controls.TextBlock -Property @{
  Text = $Message
  Foreground = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromRgb(209, 213, 219))
  FontSize = 13
  LineHeight = 21
  TextWrapping = [System.Windows.TextWrapping]::Wrap
  MaxWidth = 360
  MaxHeight = 210
  TextTrimming = [System.Windows.TextTrimming]::CharacterEllipsis
  Margin = [System.Windows.Thickness]::new(0, 9, 0, 0)
}
[void]$stack.Children.Add($messageBlock)

$hintBlock = New-Object System.Windows.Controls.TextBlock -Property @{
  Text = "单击关闭 · $Duration 秒后自动关闭"
  Foreground = [System.Windows.Media.SolidColorBrush]::new([System.Windows.Media.Color]::FromRgb(156, 163, 175))
  FontSize = 11
  Margin = [System.Windows.Thickness]::new(0, 12, 0, 0)
}
[void]$stack.Children.Add($hintBlock)

$border.Child = $stack
$window.Content = $border

$timer = New-Object System.Windows.Threading.DispatcherTimer
$timer.Interval = [TimeSpan]::FromSeconds($Duration)
$timer.Add_Tick({
  $timer.Stop()
  $window.Close()
})
$window.Add_MouseLeftButtonDown({ $window.Close() })
$window.Add_Loaded({
  [void]$window.Activate()
  $window.UpdateLayout()
  $area = [System.Windows.Forms.Screen]::FromPoint([System.Windows.Forms.Cursor]::Position).WorkingArea
  $source = [System.Windows.PresentationSource]::FromVisual($window)
  $scale = $source.CompositionTarget.TransformFromDevice
  $window.Left = ($area.Right * $scale.M11) - $window.ActualWidth - 20
  $window.Top = ($area.Bottom * $scale.M22) - $window.ActualHeight - 20
  $timer.Start()
})
$window.Add_Closed({
  [System.Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown()
})

[void]$window.Show()
[void][System.Windows.Threading.Dispatcher]::Run()
